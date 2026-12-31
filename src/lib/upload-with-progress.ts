import { ensureApiSession, getCachedApiSessionToken } from '@/lib/api-client';

export type UploadResult = {
  status: number;
  headers: Headers;
  body: ArrayBuffer;
};

function sendUploadXhr(
  url: string,
  form: FormData,
  onProgress?: (percent: number) => void,
  signal?: AbortSignal,
): Promise<UploadResult> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Upload aborted', 'AbortError'));
      return;
    }
    const xhr = new XMLHttpRequest();
    const abort = () => xhr.abort();
    signal?.addEventListener('abort', abort);
    xhr.open('POST', url);
    xhr.withCredentials = true;
    const token = getCachedApiSessionToken();
    if (token) {
      xhr.setRequestHeader('x-pdfpixels-token', token);
    }
    xhr.responseType = 'arraybuffer';
    xhr.upload.onprogress = (event) => {
      if (!onProgress || !event.lengthComputable || event.total <= 0) return;
      onProgress(Math.min(70, Math.round((event.loaded / event.total) * 70)));
    };
    xhr.onerror = () => {
      signal?.removeEventListener('abort', abort);
      reject(new Error('Upload failed'));
    };
    xhr.onabort = () => {
      signal?.removeEventListener('abort', abort);
      reject(new DOMException('Upload aborted', 'AbortError'));
    };
    xhr.onload = () => {
      signal?.removeEventListener('abort', abort);
      onProgress?.(90);
      const headers = new Headers();
      for (const line of xhr.getAllResponseHeaders().trim().split(/[\r\n]+/)) {
        const index = line.indexOf(':');
        if (index === -1) continue;
        headers.append(line.slice(0, index).trim(), line.slice(index + 1).trim());
      }
      resolve({
        status: xhr.status,
        headers,
        body: xhr.response instanceof ArrayBuffer ? xhr.response : new ArrayBuffer(0),
      });
    };
    xhr.send(form);
  });
}

export async function uploadForm(
  url: string,
  form: FormData,
  onProgress?: (percent: number) => void,
  signal?: AbortSignal,
): Promise<UploadResult> {
  if (url.startsWith('/api/')) {
    await ensureApiSession(false);
  }

  const firstAttempt = await sendUploadXhr(url, form, onProgress, signal);
  if (
    url.startsWith('/api/') &&
    firstAttempt.status === 403 &&
    firstAttempt.headers.get('X-PdfPixels-Auth') === 'session-required'
  ) {
    const refreshed = await ensureApiSession(true);
    if (refreshed) {
      return sendUploadXhr(url, form, onProgress, signal);
    }
  }
  return firstAttempt;
}

export function fetchWithUploadProgress(
  url: string,
  form: FormData,
  onProgress?: (percent: number) => void,
  signal?: AbortSignal,
): Promise<Response> {
  return uploadForm(url, form, onProgress, signal).then(
    (result) => new Response(result.body, { status: result.status, headers: result.headers }),
  );
}

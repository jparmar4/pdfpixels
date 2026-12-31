/// <reference lib="webworker" />

import { enhanceDocument, type EnhanceSettings } from '@/lib/pdf-enhance';

interface EnhanceJob {
  buffer: ArrayBuffer;
  width: number;
  height: number;
  settings: EnhanceSettings;
  detailScale: number;
}

self.addEventListener('message', (event: MessageEvent<EnhanceJob>) => {
  const { buffer, width, height, settings, detailScale } = event.data;
  try {
    enhanceDocument(new Uint8ClampedArray(buffer), width, height, settings, detailScale);
    self.postMessage({ buffer }, [buffer]);
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : 'Enhancement failed' });
  }
});

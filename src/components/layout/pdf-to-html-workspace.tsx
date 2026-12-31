'use client';

import { Check, Copy, Download, FileCode2, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useActiveTool } from '@/hooks/use-active-tool';
import { recordDownloadSuccess } from '@/lib/ads-config';
import { FileUpload } from './file-upload';
import { PostDownloadPanel } from './post-download-panel';
import { ServerProgressHint } from './server-progress-hint';
import { ToolLimitNotice } from './tool-limit-notice';
import { ToolPageHeader } from './tool-page-header';

export function PdfToHtmlWorkspace() {
  const { activeTool, uploadedFile, isProcessing, progress, setIsProcessing, setProgress, reset } = useActiveTool();
  const [html, setHtml] = useState('');
  const [wordCount, setWordCount] = useState(0);
  const [pageCount, setPageCount] = useState(0);
  const [copied, setCopied] = useState(false);
  const [view, setView] = useState<'preview' | 'source'>('preview');
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!uploadedFile) {
      setHtml('');
      setWordCount(0);
      setPageCount(0);
      setCopied(false);
      setView('preview');
      return;
    }

    let active = true;
    setError('');
    (async () => {
      setIsProcessing(true);
      setProgress(0);
      try {
        const formData = new FormData();
        formData.append('file', uploadedFile);
        const { fetchWithUploadProgress } = await import('@/lib/upload-with-progress');
        const res = await fetchWithUploadProgress('/api/pdf/to-html', formData, setProgress);
        if (!res.ok) {
          const err = await res.json().catch(() => ({ error: 'HTML conversion failed' }));
          throw new Error(err.error || 'Failed to convert PDF to HTML');
        }
        const data = await res.json();
        if (!active) return;
        setHtml(data.html || '');
        setWordCount(data.wordCount || 0);
        setPageCount(data.pageCount || 0);
        setProgress(100);
        toast.success(`Converted ${data.pageCount || 0} page${data.pageCount === 1 ? '' : 's'} to HTML`);
      } catch (err: unknown) {
        if (active) {
          const message = err instanceof Error ? err.message : 'HTML conversion failed';
          setError(message);
          toast.error(message);
        }
      } finally {
        if (active) setIsProcessing(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [uploadedFile, attempt, setIsProcessing, setProgress]);

  const chainFile = useMemo(
    () => (html ? new File([html], (uploadedFile?.name || 'document.pdf').replace(/\.pdf$/i, '') + '.html', { type: 'text/html' }) : null),
    [html, uploadedFile],
  );

  const handleReset = useCallback(() => {
    reset();
    setHtml('');
    setWordCount(0);
    setPageCount(0);
    setCopied(false);
  }, [reset]);

  const handleCopy = () => {
    if (!html) return;
    void navigator.clipboard.writeText(html);
    setCopied(true);
    toast.success('HTML copied');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    if (!html) return;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = uploadedFile ? uploadedFile.name.replace(/\.pdf$/i, '.html') : 'document.html';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    recordDownloadSuccess();
    toast.success('Downloaded HTML file');
  };

  return (
    <div className="container mx-auto px-4 lg:px-8 py-8 max-w-5xl">
      <ToolPageHeader
        title={activeTool?.name || 'PDF to HTML'}
        description={activeTool?.description || 'Turn PDF pages into a readable HTML document with headings, lists, and page sections.'}
        icon={<FileCode2 className="h-7 w-7 text-white" />}
        onReset={handleReset}
      />
      <ToolLimitNotice
        limits={[
          'PDF only · max 50 MB',
          'Rebuilds headings and lists from page layout',
          'Preview, copy, or download a standalone .html file',
        ]}
      />

      {!uploadedFile ? (
        <div className="mt-8">
          <FileUpload accept=".pdf,application/pdf" />
        </div>
      ) : (
        <div className="mt-8 space-y-6">
          <div className="bg-card border rounded-2xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <span className="font-semibold text-sm truncate max-w-[250px]">{uploadedFile.name}</span>
              <Badge variant="outline" className="font-mono text-xs">{pageCount} pages</Badge>
              <Badge variant="secondary" className="font-mono text-xs">{wordCount} words</Badge>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" variant={view === 'preview' ? 'default' : 'outline'} onClick={() => setView('preview')} className="text-xs">
                Preview
              </Button>
              <Button size="sm" variant={view === 'source' ? 'default' : 'outline'} onClick={() => setView('source')} className="text-xs">
                HTML source
              </Button>
              <Button size="sm" variant="outline" onClick={handleCopy} className="gap-1.5 text-xs" disabled={!html}>
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy HTML'}
              </Button>
              <Button size="sm" onClick={handleDownload} className="gap-1.5 text-xs" disabled={!html}>
                <Download className="w-3.5 h-3.5" /> Download .HTML
              </Button>
              <Button size="sm" variant="ghost" onClick={handleReset} className="text-xs text-muted-foreground">
                <RotateCcw className="w-3.5 h-3.5 mr-1.5" /> Start Over
              </Button>
            </div>
          </div>

          {isProcessing && (
            <ServerProgressHint
              active={isProcessing}
              progress={progress}
              engineLabel="PDF text layout engine"
              typicalRange="2–12s"
            />
          )}

          {error ? (
            <div role="alert" className="space-y-4 rounded-2xl border border-destructive/40 bg-destructive/10 p-8 text-center text-sm">
              <p className="text-destructive">{error}</p>
              <Button type="button" variant="outline" size="sm" onClick={() => setAttempt((n) => n + 1)}>Try again</Button>
            </div>
          ) : view === 'preview' ? (
            <iframe
              title="Converted HTML preview"
              sandbox=""
              srcDoc={html || '<p style="font-family:sans-serif;padding:24px;color:#64748b">Converting PDF to HTML…</p>'}
              className="w-full min-h-[520px] rounded-2xl border bg-white shadow-sm"
            />
          ) : (
            <div className="relative border rounded-2xl bg-card shadow-sm p-6 overflow-hidden">
              <textarea
                readOnly
                value={html}
                rows={18}
                aria-label="Converted HTML source"
                className="w-full bg-transparent font-mono text-xs md:text-sm leading-relaxed outline-none resize-y text-foreground/90 select-text"
                placeholder={isProcessing ? 'Converting PDF to HTML…' : 'No HTML extracted'}
              />
            </div>
          )}

          {html && (
            <div className="flex flex-col items-center gap-3 pt-2">
              <PostDownloadPanel
                refreshKey={wordCount}
                chainFile={chainFile}
                formatLabel="HTML"
                fileName={uploadedFile ? uploadedFile.name.replace(/\.pdf$/i, '.html') : 'document.html'}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

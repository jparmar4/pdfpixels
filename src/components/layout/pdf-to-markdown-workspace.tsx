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
import { ToolLimitNotice } from './tool-limit-notice';
import { ToolPageHeader } from './tool-page-header';

export function PdfToMarkdownWorkspace() {
  const { activeTool, uploadedFile, isProcessing, setIsProcessing, setProgress, reset } = useActiveTool();
  const [markdown, setMarkdown] = useState('');
  const [wordCount, setWordCount] = useState(0);
  const [pageCount, setPageCount] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!uploadedFile) {
      setMarkdown('');
      setWordCount(0);
      setPageCount(0);
      setCopied(false);
      return;
    }

    let active = true;
    (async () => {
      setIsProcessing(true);
      setProgress(0);
      try {
        const formData = new FormData();
        formData.append('file', uploadedFile);
        const { fetchWithUploadProgress } = await import('@/lib/upload-with-progress');
        const res = await fetchWithUploadProgress('/api/pdf/to-markdown', formData, setProgress);
        if (!res.ok) {
          const err = await res.json().catch(() => ({ error: 'Markdown conversion failed' }));
          throw new Error(err.error || 'Failed to convert PDF to Markdown');
        }
        const data = await res.json();
        if (!active) return;
        setMarkdown(data.markdown || '');
        setWordCount(data.wordCount || 0);
        setPageCount(data.pageCount || 0);
        setProgress(100);
        toast.success(`Converted ${data.pageCount || 0} page${data.pageCount === 1 ? '' : 's'} to Markdown`);
      } catch (err: unknown) {
        if (active) toast.error(err instanceof Error ? err.message : 'Markdown conversion failed');
      } finally {
        if (active) setIsProcessing(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [uploadedFile, setIsProcessing, setProgress]);

  const chainFile = useMemo(
    () => (markdown ? new File([markdown], (uploadedFile?.name || 'document.pdf').replace(/\.pdf$/i, '') + '.md', { type: 'text/markdown' }) : null),
    [markdown, uploadedFile],
  );

  const handleReset = useCallback(() => {
    reset();
    setMarkdown('');
    setWordCount(0);
    setPageCount(0);
    setCopied(false);
  }, [reset]);

  const handleCopy = () => {
    if (!markdown) return;
    void navigator.clipboard.writeText(markdown);
    setCopied(true);
    toast.success('Markdown copied');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    if (!markdown) return;
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = uploadedFile ? uploadedFile.name.replace(/\.pdf$/i, '.md') : 'document.md';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    recordDownloadSuccess();
    toast.success('Downloaded Markdown file');
  };

  return (
    <div className="container mx-auto px-4 lg:px-8 py-8 max-w-5xl">
      <ToolPageHeader
        title={activeTool?.name || 'PDF to Markdown'}
        description={activeTool?.description || 'Turn PDF pages into clean Markdown with headings, lists, and paragraph breaks.'}
        icon={<FileCode2 className="h-7 w-7 text-white" />}
        onReset={handleReset}
      />
      <ToolLimitNotice
        limits={[
          'PDF only · max 50 MB',
          'Rebuilds headings and lists from page layout',
          'Copy Markdown or download a .md file',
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
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" onClick={handleCopy} className="gap-1.5 text-xs" disabled={!markdown}>
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy Markdown'}
              </Button>
              <Button size="sm" onClick={handleDownload} className="gap-1.5 text-xs" disabled={!markdown}>
                <Download className="w-3.5 h-3.5" /> Download .MD
              </Button>
              <Button size="sm" variant="ghost" onClick={handleReset} className="text-xs text-muted-foreground">
                <RotateCcw className="w-3.5 h-3.5 mr-1.5" /> Start Over
              </Button>
            </div>
          </div>

          <div className="relative border rounded-2xl bg-card shadow-sm p-6 overflow-hidden">
            <textarea
              readOnly
              value={markdown}
              rows={18}
              className="w-full bg-transparent font-mono text-xs md:text-sm leading-relaxed outline-none resize-y text-foreground/90 select-text"
              placeholder={isProcessing ? 'Converting PDF to Markdown…' : 'No Markdown extracted'}
            />
          </div>

          {markdown && (
            <div className="flex flex-col items-center gap-3 pt-2">
              <PostDownloadPanel refreshKey={wordCount} chainFile={chainFile} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

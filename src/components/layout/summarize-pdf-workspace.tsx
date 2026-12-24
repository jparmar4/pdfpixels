'use client';

import { Check, Copy, Download, RotateCcw, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useActiveTool } from '@/hooks/use-active-tool';
import { recordDownloadSuccess } from '@/lib/ads-config';
import { FileUpload } from './file-upload';
import { PostDownloadPanel } from './post-download-panel';
import { ToolLimitNotice } from './tool-limit-notice';
import { ToolPageHeader } from './tool-page-header';

type SummaryLength = 'short' | 'medium' | 'long';

export function SummarizePdfWorkspace() {
  const { activeTool, uploadedFile, isProcessing, setIsProcessing, setProgress, reset } = useActiveTool();
  const [length, setLength] = useState<SummaryLength>('medium');
  const [summary, setSummary] = useState('');
  const [keyPoints, setKeyPoints] = useState<string[]>([]);
  const [keywords, setKeywords] = useState<string[]>([]);
  const [wordCount, setWordCount] = useState(0);
  const [copied, setCopied] = useState(false);

  const runSummary = useCallback(async (file: File, nextLength: SummaryLength) => {
    setIsProcessing(true);
    setProgress(0);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('length', nextLength);
      const { fetchWithUploadProgress } = await import('@/lib/upload-with-progress');
      const res = await fetchWithUploadProgress('/api/pdf/summarize', formData, setProgress);
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Summary failed' }));
        throw new Error(err.error || 'Failed to summarize PDF');
      }
      const data = await res.json();
      setSummary(data.summary || '');
      setKeyPoints(Array.isArray(data.keyPoints) ? data.keyPoints : []);
      setKeywords(Array.isArray(data.keywords) ? data.keywords : []);
      setWordCount(data.wordCount || 0);
      setProgress(100);
      toast.success('Summary ready');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Summary failed');
    } finally {
      setIsProcessing(false);
    }
  }, [setIsProcessing, setProgress]);

  useEffect(() => {
    if (!uploadedFile) {
      setSummary('');
      setKeyPoints([]);
      setKeywords([]);
      setWordCount(0);
      setCopied(false);
      return;
    }
    void runSummary(uploadedFile, length);
  }, [uploadedFile, length, runSummary]);

  const handleReset = useCallback(() => {
    reset();
    setSummary('');
    setKeyPoints([]);
    setKeywords([]);
    setWordCount(0);
    setCopied(false);
  }, [reset]);

  const exportText = keyPoints.length
    ? `# Summary\n\n${summary}\n\n## Key points\n\n${keyPoints.map((point) => `- ${point}`).join('\n')}\n`
    : summary;

  const handleCopy = () => {
    if (!exportText) return;
    void navigator.clipboard.writeText(exportText);
    setCopied(true);
    toast.success('Summary copied');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    if (!exportText) return;
    const blob = new Blob([exportText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = uploadedFile ? uploadedFile.name.replace(/\.pdf$/i, '-summary.txt') : 'summary.txt';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    recordDownloadSuccess();
    toast.success('Downloaded summary');
  };

  return (
    <div className="container mx-auto px-4 lg:px-8 py-8 max-w-5xl">
      <ToolPageHeader
        title={activeTool?.name || 'Summarize PDF'}
        description={activeTool?.description || 'Extract the key points from a PDF into a short, readable summary.'}
        icon={<Sparkles className="h-7 w-7 text-white" />}
        onReset={handleReset}
      />
      <ToolLimitNotice
        limits={[
          'PDF only · max 50 MB',
          'Summary uses sentences already in the PDF',
          'Choose short, medium, or long, then download',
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
              <Badge variant="outline" className="font-mono text-xs">{wordCount} source words</Badge>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {(['short', 'medium', 'long'] as SummaryLength[]).map((option) => (
                <Button
                  key={option}
                  size="sm"
                  variant={length === option ? 'default' : 'outline'}
                  onClick={() => setLength(option)}
                  className="h-8 rounded-xl text-xs capitalize"
                  disabled={isProcessing}
                >
                  {option}
                </Button>
              ))}
              <Button size="sm" variant="outline" onClick={handleCopy} className="gap-1.5 text-xs" disabled={!summary}>
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </Button>
              <Button size="sm" onClick={handleDownload} className="gap-1.5 text-xs" disabled={!summary}>
                <Download className="w-3.5 h-3.5" /> Download
              </Button>
              <Button size="sm" variant="ghost" onClick={handleReset} className="text-xs text-muted-foreground">
                <RotateCcw className="w-3.5 h-3.5 mr-1.5" /> Start Over
              </Button>
            </div>
          </div>

          <div className="rounded-2xl border bg-card p-6 shadow-sm space-y-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Summary</p>
              <p className="mt-2 text-sm leading-relaxed text-foreground/90">
                {summary || (isProcessing ? 'Reading the PDF and ranking key sentences…' : 'No summary yet')}
              </p>
            </div>
            {keyPoints.length > 0 && (
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Key points</p>
                <ul className="mt-2 space-y-2 text-sm leading-relaxed">
                  {keyPoints.map((point) => (
                    <li key={point} className="rounded-xl bg-muted/40 px-3 py-2">{point}</li>
                  ))}
                </ul>
              </div>
            )}
            {keywords.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {keywords.map((keyword) => (
                  <Badge key={keyword} variant="secondary">{keyword}</Badge>
                ))}
              </div>
            )}
          </div>

          {summary && (
            <div className="flex flex-col items-center gap-3 pt-2">
              <PostDownloadPanel refreshKey={summary.length} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

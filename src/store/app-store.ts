import { create } from 'zustand';
import { trackToolEvent } from '@/lib/analytics-events';

export type ActiveTool = {
  id: string;
  name: string;
  description: string;
  locale?: string;
};

type AppState = {
  activeTool: ActiveTool | null;
  uploadedFile: File | null;
  processedImage: string | null;
  isProcessing: boolean;
  progress: number;
  hasMobileCtaBar: boolean;

  setActiveTool: (tool: ActiveTool | null) => void;
  setUploadedFile: (file: File | null) => void;
  setProcessedImage: (image: string | null) => void;
  setIsProcessing: (processing: boolean) => void;
  setProgress: (progress: number | ((prev: number) => number)) => void;
  setHasMobileCtaBar: (active: boolean) => void;
  reset: () => void;
  fullReset: () => void;
};

export const useAppStore = create<AppState>((set) => ({
  activeTool: null,
  uploadedFile: null,
  processedImage: null,
  isProcessing: false,
  progress: 0,
  hasMobileCtaBar: false,

  setActiveTool: (tool) => set({ activeTool: tool }),
  setUploadedFile: (file) => set({ uploadedFile: file, processedImage: null, progress: 0 }),
  setProcessedImage: (image) => set({ processedImage: image, isProcessing: false }),
  setIsProcessing: (processing) => set((state) => {
    if (processing && !state.isProcessing) {
      trackToolEvent('tool_process_start', { tool_id: state.activeTool?.id || 'unknown' });
    } else if (!processing && state.isProcessing) {
      const succeeded = state.progress >= 100;
      trackToolEvent(succeeded ? 'tool_process_success' : 'tool_process_error', {
        tool_id: state.activeTool?.id || 'unknown',
        progress: Math.round(state.progress),
      });
    }
    return { isProcessing: processing };
  }),
  setProgress: (progress) => set((state) => ({
    progress: typeof progress === 'function' ? progress(state.progress) : progress
  })),
  setHasMobileCtaBar: (active) => set({ hasMobileCtaBar: active }),
  reset: () => set((_state) => ({
    // Preserve activeTool so the workspace stays visible after reset
    uploadedFile: null,
    processedImage: null,
    isProcessing: false,
    progress: 0,
    hasMobileCtaBar: false,
  })),
  fullReset: () => set({
    activeTool: null,
    uploadedFile: null,
    processedImage: null,
    isProcessing: false,
    progress: 0,
    hasMobileCtaBar: false,
  }),
}));

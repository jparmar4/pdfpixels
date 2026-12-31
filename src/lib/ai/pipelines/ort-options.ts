/**
 * Shared ONNX Runtime session settings. Shared hosts often expose dozens of
 * cores behind a small CPU quota; ORT's default of one thread per core then
 * spends its time being throttled. The arena is off so memory is returned
 * after each inference.
 */
export function ortThreads(max = 2): number {
  const configured = parseInt(process.env.SEGMENTATION_THREADS || '', 10);
  if (Number.isFinite(configured) && configured > 0) return Math.min(8, configured);
  return max;
}

export function ortSessionOptions(maxThreads = 2) {
  return {
    graphOptimizationLevel: 'all',
    executionMode: 'sequential',
    intraOpNumThreads: ortThreads(maxThreads),
    interOpNumThreads: 1,
    enableCpuMemArena: false,
    enableMemPattern: false,
    logSeverityLevel: 3,
  };
}

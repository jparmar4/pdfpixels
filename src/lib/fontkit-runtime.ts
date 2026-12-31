/**
 * fontkit's Indic shaper was compiled with Babel and expects a global
 * `regeneratorRuntime`. It only uses simple generators, so this covers them.
 */
export function ensureFontkitRuntime(): void {
  const g = globalThis as { regeneratorRuntime?: unknown };
  if (g.regeneratorRuntime) return;
  const STOP = Symbol('stop');
  g.regeneratorRuntime = {
    mark: (fn: unknown) => fn,
    wrap: (body: (ctx: unknown) => unknown) => {
      let done = false;
      const ctx = { next: 0 as number | string, prev: 0 as number | string, stop: () => STOP };
      return {
        next() {
          if (done) return { value: undefined, done: true };
          const value = body(ctx);
          if (value === STOP) {
            done = true;
            return { value: undefined, done: true };
          }
          return { value, done: false };
        },
        [Symbol.iterator]() {
          return this;
        },
      };
    },
  };
}

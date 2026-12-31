import childProcess, { type ChildProcess } from 'child_process';
import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { pipeline } from 'stream/promises';
import workerThreads, { type Worker } from 'worker_threads';
import { ortSessionOptions } from './ort-options';

/**
 * BiRefNet_lite (MIT, Zheng Peng et al.) at 512x512. ONNX Runtime blocks the
 * calling thread, so inference runs in a separate process that can be killed
 * on timeout and whose memory is fully returned when idle.
 * See models/segmentation/LICENSE-birefnet.txt.
 */
export const BIREFNET_MODEL = {
  file: 'birefnet-lite-512.onnx',
  side: 512,
  bytes: 47_117_497,
  sha256: 'f65676481739d7859b40afb039b81106e177a02c557a837527d31a5d77f2eb1c',
};

const envInt = (name: string, fallback: number, min: number, max: number) => {
  const v = parseInt(process.env[name] || '', 10);
  return Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : fallback;
};

/** Total time one request may spend waiting for, loading and running the model. */
const budgetMs = () => envInt('SEGMENTATION_TIMEOUT_MS', 25_000, 100, 40_000);
const IDLE_MS = 10 * 60_000;
const MAX_WAITING = 2;
const MIN_FREE_MB = 800;

export type BiRefNetMask = { mask: Uint8Array; side: number; ms: number };

// Input is RGB bytes, output is alpha bytes.
const WORKER_SOURCE = `
const wt = require('worker_threads');
const inThread = !wt.isMainThread;
const send = (m, t) => inThread ? wt.parentPort.postMessage(m, t || []) : process.send(m);
const onMsg = (f) => inThread ? wt.parentPort.on('message', f) : process.on('message', f);
if (!inThread) process.on('disconnect', () => process.exit(0));
const MEAN = [0.485, 0.456, 0.406], STD = [0.229, 0.224, 0.225];
const LUT = MEAN.map((m, c) => Float32Array.from({ length: 256 }, (_, v) => (v / 255 - m) / STD[c]));
let ort, session;
onMsg(async (msg) => {
  try {
    if (msg.type === 'load') {
      ort = require(msg.ortPath);
      session = await ort.InferenceSession.create(msg.modelPath, msg.options);
      send({ type: 'ready' });
      return;
    }
    const s = msg.side, n = s * s, rgb = msg.rgb, x = new Float32Array(3 * n);
    for (let i = 0; i < n; i++) { x[i] = LUT[0][rgb[i * 3]]; x[n + i] = LUT[1][rgb[i * 3 + 1]]; x[2 * n + i] = LUT[2][rgb[i * 3 + 2]]; }
    const t = Date.now();
    const out = session.outputNames[0];
    const r = await session.run({ [session.inputNames[0]]: new ort.Tensor('float32', x, [1, 3, s, s]) }, [out]);
    const d = r[out].data;
    if (!d || d.length !== n) throw new Error('Unexpected mask size');
    const mask = new Uint8Array(n);
    for (let i = 0; i < n; i++) mask[i] = Math.round(255 / (1 + Math.exp(-d[i])));
    send({ type: 'mask', mask, ms: Date.now() - t }, [mask.buffer]);
  } catch (e) {
    send({ type: 'error', message: String((e && e.message) || e) });
  }
});
send({ type: 'hello' });
`;

type Msg = { type: string; mask?: Uint8Array; ms?: number; message?: string };
type Handle = {
  killable: boolean;
  call: (msg: { type: string; [k: string]: unknown }, timeoutMs: number, transfer?: ArrayBuffer[]) => Promise<Msg>;
  kill: () => void;
  ref: (on: boolean) => void;
  alive: () => boolean;
};
class TimeoutError extends Error {}

type Health = { failures: number; until: number; running?: { pid: number; at: number } };
type State = {
  handle: Handle | null;
  busy: boolean;
  waiting: Array<() => void>;
  idle: ReturnType<typeof setTimeout> | null;
  health: Health | null;
  draining: boolean;
  modelPath: string | null;
  lastMs: number;
  strikes: number;
};

const g = globalThis as unknown as { __ppBiRefNet?: State };
const state: State = (g.__ppBiRefNet ??= {
  handle: null, busy: false, waiting: [], idle: null, health: null, draining: false, modelPath: null, lastMs: 0, strikes: 0,
});

// Health survives restarts, so a host that is too slow or kills the server
// mid-inference doesn't make every visitor wait for the same failure.
const stateDir = () => process.env.SEGMENTATION_STATE_DIR || path.join(os.tmpdir(), 'pdfpixels-models');
const healthFile = () => path.join(stateDir(), 'birefnet-health.json');

function pidAlive(pid: number) {
  try { process.kill(pid, 0); return true; } catch (e) { return (e as NodeJS.ErrnoException).code === 'EPERM'; }
}

function health(): Health {
  if (state.health) return state.health;
  let h: Health = { failures: 0, until: 0 };
  try {
    const saved = JSON.parse(fs.readFileSync(healthFile(), 'utf8')) as Health;
    if (Number.isFinite(saved.failures) && Number.isFinite(saved.until)) h = saved;
  } catch { /* first run */ }
  state.health = h;
  if (h.running && h.running.pid !== process.pid && !pidAlive(h.running.pid)) {
    const recent = Date.now() - h.running.at < 60 * 60_000;
    delete h.running;
    if (recent) backOff('the server stopped during the last inference');
    else saveHealth();
  }
  return h;
}

function saveHealth() {
  try {
    fs.mkdirSync(stateDir(), { recursive: true });
    fs.writeFileSync(healthFile(), JSON.stringify(state.health));
  } catch { /* best effort */ }
}

function backOff(reason: string) {
  const h = health();
  h.failures += 1;
  const pause = Math.min(60 * 60_000, 2 * 60_000 * 2 ** (h.failures - 1));
  h.until = Date.now() + pause;
  delete h.running;
  saveHealth();
  console.warn(`BiRefNet paused for ${Math.round(pause / 60_000)} min (${reason}); using the fallback model.`);
}

async function resolveModel(): Promise<string | null> {
  if (state.modelPath) return state.modelPath;
  const custom = process.env.BIREFNET_ONNX_MODEL_PATH;
  const file = custom || path.resolve(process.cwd(), 'models', 'segmentation', BIREFNET_MODEL.file);
  try {
    if (!custom) {
      if (fs.statSync(file).size !== BIREFNET_MODEL.bytes) throw new Error('size mismatch');
      const hash = crypto.createHash('sha256');
      await pipeline(fs.createReadStream(file), hash);
      if (hash.digest('hex') !== BIREFNET_MODEL.sha256) throw new Error('checksum mismatch');
    } else if (!fs.existsSync(file)) throw new Error('missing file');
    return (state.modelPath = file);
  } catch (e) {
    backOff(`model file unusable: ${(e as Error).message}`);
    return null;
  }
}

function makeHandle(
  killable: boolean,
  post: (msg: object, transfer?: ArrayBuffer[]) => void,
  listen: (onMsg: (m: Msg) => void, onExit: (why: string) => void) => void,
  stop: () => void,
  ref: (on: boolean) => void,
): Handle {
  let dead: string | null = null;
  let pending: { resolve: (m: Msg) => void; reject: (e: Error) => void } | null = null;
  let early: Msg | null = null;
  listen(
    (m) => {
      if (!pending) { early = m; return; }
      const p = pending;
      pending = null;
      if (m.type === 'error') p.reject(new Error(m.message)); else p.resolve(m);
    },
    (why) => {
      dead ??= why;
      if (pending) { const p = pending; pending = null; p.reject(new Error(why)); }
    },
  );
  return {
    killable,
    ref,
    alive: () => !dead,
    kill: () => { dead ??= 'stopped'; stop(); },
    call: (msg, timeoutMs, transfer) => new Promise<Msg>((resolve, reject) => {
      if (dead) return reject(new Error(dead));
      if (early) { const m = early; early = null; return resolve(m); }
      const timer = setTimeout(() => { pending = null; reject(new TimeoutError(`${msg.type} timed out`)); }, Math.max(1, timeoutMs));
      const p = {
        resolve: (m: Msg) => { clearTimeout(timer); resolve(m); },
        reject: (e: Error) => { clearTimeout(timer); pending = null; reject(e); },
      };
      pending = p;
      try { if (msg.type !== 'hello') post(msg, transfer); } catch (e) { p.reject(e as Error); }
    }),
  };
}

function spawnProcess(): Handle {
  // Hosting wrappers such as lsnode replace execPath with a binary that can't run -e.
  const bin = /^node(\d*)(\.exe)?$/i.test(path.basename(process.execPath)) ? process.execPath : 'node';
  const env = { ...process.env };
  delete env.NODE_OPTIONS;
  // Indirect so bundlers leave this runtime spawn alone.
  const spawn = childProcess.spawn;
  const child: ChildProcess = spawn(bin, ['-e', WORKER_SOURCE], {
    stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
    serialization: 'advanced',
    windowsHide: true,
    env,
  });
  return makeHandle(
    true,
    (msg) => { child.send(msg); },
    (onMsg, onExit) => {
      child.on('message', (m) => onMsg(m as Msg));
      child.on('error', (e) => onExit(e.message));
      child.on('exit', (code, signal) => onExit(`worker exited (${signal || code})`));
    },
    () => { child.kill('SIGKILL'); },
    (on) => {
      if (on) { child.ref(); child.channel?.ref(); } else { child.unref(); child.channel?.unref(); }
    },
  );
}

function spawnThread(): Handle {
  const Thread = workerThreads.Worker;
  const thread: Worker = new Thread(WORKER_SOURCE, { eval: true });
  return makeHandle(
    false,
    (msg, transfer) => thread.postMessage(msg, transfer),
    (onMsg, onExit) => {
      thread.on('message', (m) => onMsg(m as Msg));
      thread.on('error', (e) => onExit(e instanceof Error ? e.message : String(e)));
      thread.on('exit', () => { state.draining = false; onExit('worker exited'); });
    },
    () => { void thread.terminate(); },
    (on) => { if (on) thread.ref(); else thread.unref(); },
  );
}

async function boot(make: () => Handle): Promise<Handle> {
  const h = make();
  try {
    await h.call({ type: 'hello' }, 6_000);
    return h;
  } catch (e) {
    h.kill();
    throw e;
  }
}

function retire(h: Handle, midRun = false) {
  if (state.handle === h) state.handle = null;
  // Native inference inside a thread can't be interrupted; hold off until it ends.
  if (!h.killable && midRun && h.alive()) {
    state.draining = true;
    h.ref(false);
  }
  h.kill();
}

async function getHandle(modelPath: string, deadline: number): Promise<Handle> {
  if (state.handle?.alive()) return state.handle;
  let h: Handle;
  if (process.env.SEGMENTATION_WORKER === 'thread') h = await boot(spawnThread);
  else {
    try {
      h = await boot(spawnProcess);
    } catch (e) {
      console.warn('BiRefNet process unavailable, using a worker thread:', (e as Error).message);
      h = await boot(spawnThread);
    }
  }
  const local = path.resolve(process.cwd(), 'node_modules', 'onnxruntime-node');
  try {
    await h.call(
      { type: 'load', ortPath: fs.existsSync(local) ? local : 'onnxruntime-node', modelPath, options: ortSessionOptions(3) },
      Math.max(10_000, deadline - Date.now()),
    );
  } catch (e) {
    retire(h, e instanceof TimeoutError);
    throw e;
  }
  state.handle = h;
  return h;
}

function hasHeadroom(): boolean {
  if (state.handle?.alive()) return true;
  const limit = typeof process.constrainedMemory === 'function' ? process.constrainedMemory() : 0;
  // Only meaningful inside a memory-limited container.
  if (!limit || limit >= os.totalmem() || typeof process.availableMemory !== 'function') return true;
  return process.availableMemory() > MIN_FREE_MB * 1024 * 1024;
}

function release() {
  const next = state.waiting.shift();
  if (next) next();
  else state.busy = false;
}

function acquire(waitMs: number): Promise<boolean> {
  if (!state.busy) { state.busy = true; return Promise.resolve(true); }
  // Don't queue behind work that can't finish in time.
  const expected = (state.waiting.length + 1) * (state.lastMs || 3_000);
  if (state.waiting.length >= MAX_WAITING || expected > waitMs) return Promise.resolve(false);
  return new Promise((resolve) => {
    const go = () => { clearTimeout(timer); resolve(true); };
    const timer = setTimeout(() => {
      state.waiting = state.waiting.filter((w) => w !== go);
      resolve(false);
    }, waitMs);
    state.waiting.push(go);
  });
}

const enabled = () => process.env.SEGMENTATION_ENGINE !== 'u2netp' && !state.draining && Date.now() >= health().until;

/**
 * Runs one inference at a time. Resolves null whenever the model is disabled,
 * busy, slow or failing, so the caller can fall back to the light model.
 * `prepare` must return side×side RGB bytes.
 */
export async function runBiRefNet(prepare: (side: number) => Promise<Uint8Array>): Promise<BiRefNetMask | null> {
  if (!enabled()) return null;
  const modelPath = await resolveModel();
  if (!modelPath) return null;
  if (!hasHeadroom()) { backOff('low memory'); return null; }

  const budget = budgetMs();
  const started = Date.now();
  if (!(await acquire(budget / 2))) return null;

  let h: Handle | null = null;
  let allowed = budget;
  try {
    if (!enabled()) return null;
    if (state.idle) clearTimeout(state.idle);
    const hl = health();
    hl.running = { pid: process.pid, at: Date.now() };
    saveHealth();

    const deadline = started + budget;
    const cold = !state.handle?.alive();
    h = await getHandle(modelPath, deadline);
    h.ref(true);
    const side = BIREFNET_MODEL.side;
    const rgb = new Uint8Array(await prepare(side));
    allowed = Math.max(cold ? budget * 0.75 : 0, deadline - Date.now());
    const res = await h.call({ type: 'run', side, rgb }, allowed, [rgb.buffer as ArrayBuffer]);
    state.lastMs = res.ms ?? 0;
    state.strikes = 0;
    state.health = { failures: 0, until: 0 };
    saveHealth();
    return { mask: res.mask!, side, ms: state.lastMs };
  } catch (e) {
    const timedOut = e instanceof TimeoutError;
    if (h) retire(h, timedOut);
    // Forgive one slow run on a host that was working, and runs cut short by queueing.
    const forgive = timedOut && h && (allowed < budget * 0.7 || (state.lastMs > 0 && state.strikes++ < 1));
    if (forgive) {
      delete health().running;
      saveHealth();
    } else {
      state.lastMs = 0;
      backOff((e as Error).message);
    }
    return null;
  } finally {
    if (state.handle) {
      state.handle.ref(false);
      state.idle = setTimeout(() => { if (!state.busy && state.handle) retire(state.handle); }, IDLE_MS);
      state.idle.unref?.();
    }
    release();
  }
}

/** Stops the worker and forgets past failures. */
export function resetBiRefNet() {
  if (state.idle) clearTimeout(state.idle);
  if (state.handle) retire(state.handle);
  Object.assign(state, { health: { failures: 0, until: 0 }, draining: false, modelPath: null, lastMs: 0 });
  try { fs.rmSync(healthFile(), { force: true }); } catch { /* ignore */ }
}

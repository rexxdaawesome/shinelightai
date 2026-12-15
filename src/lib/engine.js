// On-device engine: real open-source Qwen 2.5 models run with WebLLM.
// WebLLM loads from a CDN the first time it's needed, so the page stays small.
import { MODELS, CONTEXT_WINDOW } from '../config/models.js';

const WEBLLM_URL = 'https://esm.run/@mlc-ai/web-llm@0.2.89';

let webllm = null;
let engine = null;
let loadedId = null;
let quant = null;

export class EngineError extends Error {
  constructor(kind, message) {
    super(message);
    this.kind = kind;
  }
}

async function lib() {
  if (!webllm) {
    try {
      webllm = await import(/* @vite-ignore */ WEBLLM_URL);
    } catch {
      throw new EngineError('network', "The model engine couldn't download. Check your internet connection and try again.");
    }
  }
  return webllm;
}

const appConfig = () => ({ ...webllm.prebuiltAppConfig, useIndexedDBCache: !('caches' in self) });
const chatOpts = { context_window_size: CONTEXT_WINDOW };

export async function checkDevice() {
  if (quant) return quant;
  if (!('gpu' in navigator)) {
    throw new EngineError(
      'gpu',
      "This browser can't run models on your device. Use a recent Chrome or Edge on a computer, or switch the engine back to Preview in Settings."
    );
  }
  const adapter = await navigator.gpu.requestAdapter();
  if (!adapter) {
    throw new EngineError('gpu', 'No usable graphics chip was found. Turn on hardware acceleration in your browser settings, then reload.');
  }
  quant = adapter.features.has('shader-f16') ? 'q4f16_1' : 'q4f32_1';
  return quant;
}

export const modelId = (key, kind) => `${MODELS[key][kind]}-${quant || 'q4f16_1'}-MLC`;
export const isLoaded = (key, kind) => loadedId !== null && loadedId === modelId(key, kind);

export async function isDownloaded(key, kind) {
  await checkDevice();
  const w = await lib();
  try {
    return await w.hasModelInCache(modelId(key, kind), appConfig());
  } catch {
    return false;
  }
}

export async function loadModel(key, kind, onProgress) {
  await checkDevice();
  const w = await lib();
  const id = modelId(key, kind);
  if (loadedId === id) return;
  const cb = r => onProgress?.(r.progress || 0);
  try {
    if (!engine) {
      engine = await w.CreateMLCEngine(id, { appConfig: appConfig(), initProgressCallback: cb }, chatOpts);
    } else {
      engine.setInitProgressCallback(cb);
      await engine.reload(id, chatOpts);
    }
    loadedId = id;
  } catch (err) {
    loadedId = null;
    const msg = String(err?.message || err);
    if (/memory|OOM|allocate|device lost/i.test(msg)) {
      throw new EngineError('memory', `${MODELS[key].name} needs more graphics memory than this device has. Try Twilight 4.5, the smallest model.`);
    }
    if (/fetch|network|Failed to load|NetworkError/i.test(msg)) {
      throw new EngineError('network', `${MODELS[key].name} couldn't download. Check your internet connection and try again.`);
    }
    throw new EngineError('unknown', msg);
  }
}

export async function* streamReply(messages, { temperature, maxTokens }) {
  const stream = await engine.chat.completions.create({ messages, stream: true, temperature, max_tokens: maxTokens });
  for await (const chunk of stream) {
    const text = chunk.choices[0]?.delta?.content;
    if (text) yield text;
  }
}

export function stop() {
  engine?.interruptGenerate();
}

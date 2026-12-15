export const BRAND = 'ShinelightAI';

// Each model is a light source with its own colour temperature.
// `chat` and `code` are the open-source Qwen 2.5 models used when the
// on-device engine is switched on.
export const MODELS = {
  twilight: {
    key: 'twilight',
    name: 'Twilight 4.5',
    tag: 'Fastest',
    blurb: 'Quick answers for everyday tasks',
    light: '#7C6CF0',
    chat: 'Qwen2.5-0.5B-Instruct',
    code: 'Qwen2.5-Coder-0.5B-Instruct',
    size: 'about 400 MB',
    temperature: 0.6
  },
  solar: {
    key: 'solar',
    name: 'Solar Sun 5.2',
    tag: 'Balanced',
    blurb: 'Clear, detailed help for most work',
    light: '#F7C531',
    chat: 'Qwen2.5-1.5B-Instruct',
    code: 'Qwen2.5-Coder-1.5B-Instruct',
    size: 'about 1 GB',
    temperature: 0.6
  },
  bulbon: {
    key: 'bulbon',
    name: 'Bulbon 5.5',
    tag: 'Most capable',
    blurb: 'Careful work on complex tasks',
    light: '#F08A24',
    chat: 'Qwen2.5-3B-Instruct',
    code: 'Qwen2.5-Coder-3B-Instruct',
    size: 'about 2 GB',
    temperature: 0.7
  }
};

export const MODEL_ORDER = ['bulbon', 'solar', 'twilight'];
export const MODEL_LIST = MODEL_ORDER.map(k => ({ key: k, name: MODELS[k].name, tag: MODELS[k].tag }));
export const DEFAULT_MODEL = 'solar';

export const EFFORTS = ['Brief', 'Balanced', 'Detailed', 'Thorough', 'Max'];
export const EFFORT_SETTINGS = {
  Brief: { maxTokens: 256, cost: 1, hint: 'Answer in one to three sentences.' },
  Balanced: { maxTokens: 700, cost: 1, hint: 'Keep the answer focused. Use a short list only if it helps.' },
  Detailed: { maxTokens: 1100, cost: 1, hint: 'Give a complete answer with examples where useful.' },
  Thorough: { maxTokens: 1600, cost: 2, hint: 'Be thorough: cover edge cases and explain your reasoning step by step.' },
  Max: {
    maxTokens: 2048,
    cost: 3,
    hint: 'Give your most complete and carefully reasoned answer. Work through it step by step before giving the final answer.'
  }
};

export const BUILD_COST = 5;
export const BUILD_MAX_TOKENS = 3500;
export const CONTEXT_WINDOW = 8192;

export const COMMANDS = [
  { key: 'explain', name: '/explain', description: 'Explain it in plain words', prompt: 'Explain this in plain, simple words:' },
  { key: 'summarize', name: '/summarize', description: 'Shorten to the key points', prompt: 'Summarize the key points of this:' },
  { key: 'rewrite', name: '/rewrite', description: 'Make the writing clearer', prompt: 'Rewrite this so it is clearer and reads better:' },
  { key: 'fix', name: '/fix', description: 'Find and fix bugs in code', prompt: 'Find and fix the bugs in this code:' },
  { key: 'translate', name: '/translate', description: 'Translate to English', prompt: 'Translate this into English:' }
];

export const BUILD_COMMANDS = [
  { key: 'darker', name: '/dark', description: 'Add a dark colour scheme', prompt: 'Add a dark colour scheme that follows the visitor’s system setting.' },
  { key: 'mobile', name: '/mobile', description: 'Polish the phone layout', prompt: 'Improve the layout and spacing on phones.' },
  { key: 'section', name: '/section', description: 'Add a new section', prompt: 'Add a new section:' },
  { key: 'copy', name: '/copy', description: 'Rewrite the text', prompt: 'Rewrite the page copy so it is clearer and more specific.' }
];

export const estimateTokens = text => (text ? Math.ceil(text.length / 3.6) : 0);

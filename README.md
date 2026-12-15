# ShinelightAI

A chat assistant and website builder that runs entirely in the browser.

- **Chat** with three models: Twilight 4.5 (fastest), Solar Sun 5.2 (balanced) and Bulbon 5.5 (most capable).
- **Shinebase** writes a complete website as one HTML file, with a live preview, a code view, versions, download and "open in new tab".
- **Usage limits**: a 5-hour limit and a weekly limit, shown in the sidebar and in Settings → Usage.

## Engines

- **Preview** (default): sample replies and sample websites, with nothing to download. Good for showing the interface.
- **On this device**: real open-source models (Qwen 2.5 and Qwen 2.5 Coder, 0.5B to 3B) run on your GPU through WebLLM. Needs a browser with WebGPU (recent Chrome or Edge). The first use of each model downloads it, about 0.4 to 2 GB.

| ShinelightAI | Chat model | Shinebase model |
| --- | --- | --- |
| Twilight 4.5 | Qwen2.5-0.5B-Instruct | Qwen2.5-Coder-0.5B-Instruct |
| Solar Sun 5.2 | Qwen2.5-1.5B-Instruct | Qwen2.5-Coder-1.5B-Instruct |
| Bulbon 5.5 | Qwen2.5-3B-Instruct | Qwen2.5-Coder-3B-Instruct |

System prompts live in `src/config/prompts.js` and can be read in Settings → Instructions.

Usage limits and chats are stored in the browser's localStorage. They are a demo of how limits work, not a security control.

## Develop

```bash
npm install
npm run dev
```

`npm run build` writes one self-contained file, `dist/index.html`. Pushing to `main` deploys it to GitHub Pages through `.github/workflows/pages.yml`.

UI components AgentGate, ContextMeter, CallChip, ThoughtLine and PromptBar are from React Bits.

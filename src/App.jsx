import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Alert02Icon, Attachment01Icon, BubbleChatIcon, SidebarLeftIcon, SourceCodeIcon } from '@hugeicons/core-free-icons';

import PromptBar from './components/PromptBar.jsx';
import ContextMeter from './components/ContextMeter.jsx';
import Sidebar from './ui/Sidebar.jsx';
import SettingsDialog from './ui/SettingsDialog.jsx';
import Workspace from './ui/Workspace.jsx';
import Logo from './ui/Logo.jsx';
import { UserMessage, AssistantMessage } from './ui/Messages.jsx';
import {
  MODELS,
  MODEL_LIST,
  DEFAULT_MODEL,
  EFFORTS,
  EFFORT_SETTINGS,
  BUILD_COST,
  BUILD_MAX_TOKENS,
  CONTEXT_WINDOW,
  COMMANDS,
  BUILD_COMMANDS,
  estimateTokens
} from './config/models.js';
import { chatSystemPrompt, shinebaseSystemPrompt } from './config/prompts.js';
import * as device from './lib/engine.js';
import * as preview from './lib/preview.js';
import { splitBuild } from './lib/markdown.js';
import { load, save, uid } from './lib/storage.js';
import { readUsage, summarize, blockedBy, spend, resetUsage, formatReset, resetTime } from './lib/usage.js';

const MAX_FILE_CHARS = 12000;

const CHAT_SUGGESTIONS = [
  { model: 'solar', text: 'Explain how solar panels turn light into electricity' },
  { model: 'twilight', text: 'Write a short, friendly out-of-office email' },
  { model: 'bulbon', text: 'Plan a 3-day trip to Lisbon on a budget' },
  { model: 'solar', text: "What's the difference between let and const in JavaScript?" }
];
const BUILD_SUGGESTIONS = [
  'A landing page for a bakery called Crumb & Co.',
  'A portfolio site for a photographer named Ava Reyes',
  'A launch page for a budgeting app called Penny',
  'A website for a neighbourhood running club'
];

// ---------- prompt building for the on-device engine ----------
const userText = m => {
  let text = m.sent ?? m.content;
  for (const f of m.files || []) text += `\n\nAttached file "${f.name}":\n\`\`\`\n${f.text}\n\`\`\``;
  return text;
};

function systemFor(mode, modelKey, effort) {
  const s = EFFORT_SETTINGS[effort] || EFFORT_SETTINGS.Balanced;
  return mode === 'build' ? shinebaseSystemPrompt(modelKey) : chatSystemPrompt(modelKey, s.hint);
}

function buildMessages(history, modelKey, effort, mode) {
  const system = systemFor(mode, modelKey, effort);
  const maxTokens = mode === 'build' ? BUILD_MAX_TOKENS : (EFFORT_SETTINGS[effort] || EFFORT_SETTINGS.Balanced).maxTokens;
  const budget = CONTEXT_WINDOW - maxTokens - estimateTokens(system) - 64;
  const lastBuild = mode === 'build' ? history.findLastIndex(m => m.role === 'assistant' && m.content) : -1;
  const out = [];
  let used = 0;
  for (let i = history.length - 1; i >= 0; i--) {
    const m = history[i];
    if (m.role === 'assistant' && !m.content) continue;
    let content;
    if (m.role === 'user') content = userText(m);
    else if (mode === 'build' && i !== lastBuild) content = `${splitBuild(m.content).before}\n[An earlier version of the file was here.]`;
    else content = m.content;
    if (used + estimateTokens(content) > budget) {
      if (out.length) break;
      content = content.slice(-Math.max(400, Math.floor(budget * 3.6)));
    }
    out.unshift({ role: m.role, content });
    used += estimateTokens(content);
  }
  return { messages: [{ role: 'system', content: system }, ...out], maxTokens, sent: out.length };
}

function expandCommand(text, list) {
  const m = /^\/(\w+)\s*([\s\S]*)$/.exec(text);
  const cmd = m && list.find(c => c.name === `/${m[1].toLowerCase()}`);
  if (!cmd) return undefined;
  const rest = m[2].trim();
  return rest ? `${cmd.prompt}\n\n${rest}` : cmd.prompt.replace(/:$/, ' our conversation so far.');
}

// ---------- app ----------
export default function App() {
  const [settings, setSettings] = useState(() => ({ theme: 'system', engine: 'preview', ...load('settings', {}) }));
  const [mode, setMode] = useState(() => load('mode', 'chat'));
  const [threads, setThreads] = useState(() => load('threads', {}));
  const [current, setCurrent] = useState(() => load('current', { chat: null, build: null }));
  const [busy, setBusy] = useState(false);
  const [gateFor, setGateFor] = useState(null);
  const [sidebar, setSidebar] = useState(() => window.innerWidth > 900);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState('general');
  const [usageState, setUsageState] = useState(() => readUsage());
  const [now, setNow] = useState(() => Date.now());
  const [model, setModel] = useState(() => (MODELS[load('model', DEFAULT_MODEL)] ? load('model', DEFAULT_MODEL) : DEFAULT_MODEL));
  const [effort, setEffort] = useState(() => load('effort', 'Balanced'));
  const [activeVersion, setActiveVersion] = useState(null);
  const [workspaceOpen, setWorkspaceOpen] = useState(false);

  const gateResolve = useRef(null);
  const fileStore = useRef(new Map());
  const fileInput = useRef(null);
  const threadRef = useRef(null);
  const stick = useRef(true);

  const currentId = current[mode];
  const thread = currentId ? threads[currentId] : null;
  const messages = thread?.messages || [];
  const usage = summarize(usageState, now);

  // ---------- persistence and housekeeping ----------
  useEffect(() => {
    const t = setTimeout(() => save('threads', threads), busy ? 700 : 0);
    return () => clearTimeout(t);
  }, [threads, busy]);
  useEffect(() => save('current', current), [current]);
  useEffect(() => save('mode', mode), [mode]);
  useEffect(() => save('settings', settings), [settings]);
  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
  }, [settings.theme]);
  useEffect(() => {
    const id = setInterval(() => {
      setNow(Date.now());
      setUsageState(readUsage());
    }, 30_000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    const el = threadRef.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [messages, gateFor]);

  const updateMessage = useCallback((threadId, msgId, patch) => {
    setThreads(ts => {
      const t = ts[threadId];
      if (!t) return ts;
      return {
        ...ts,
        [threadId]: {
          ...t,
          messages: t.messages.map(m => (m.id === msgId ? { ...m, ...(typeof patch === 'function' ? patch(m) : patch) } : m))
        }
      };
    });
  }, []);

  // ---------- one assistant turn ----------
  const runTurn = useCallback(
    async ({ threadId, history, modelKey, effortLevel, turnMode, firstPrompt }) => {
      const m = MODELS[modelKey];
      const botId = uid();
      const lastUser = history.findLast(x => x.role === 'user');
      const bot = {
        id: botId,
        role: 'assistant',
        model: modelKey,
        effort: effortLevel,
        content: '',
        phase: 'preparing',
        files: lastUser?.files?.map(f => ({ name: f.name }))
      };
      setThreads(ts => ({ ...ts, [threadId]: { ...ts[threadId], messages: [...history, bot], updatedAt: Date.now() } }));
      setBusy(true);
      setActiveVersion(null);
      stick.current = true;
      const set = patch => updateMessage(threadId, botId, patch);
      const kind = turnMode === 'build' ? 'code' : 'chat';
      const useDevice = settings.engine === 'device';

      try {
        if (useDevice) {
          try {
            await device.checkDevice();
          } catch (err) {
            set({ phase: 'error', note: err.message, noteKind: 'error' });
            return;
          }
          if (!device.isLoaded(modelKey, kind)) {
            const downloaded = await device.isDownloaded(modelKey, kind).catch(() => false);
            if (!downloaded) {
              const decision = await new Promise(resolve => {
                gateResolve.current = resolve;
                setGateFor(botId);
              });
              await new Promise(r => setTimeout(r, 650));
              setGateFor(null);
              if (decision !== 'allow') {
                set({ phase: 'error', note: `Download cancelled. ${m.name} needs to download once before it can run on this device. Send your message again when you're ready, pick another model, or switch to Preview in Settings.` });
                return;
              }
            }
            set({ load: { status: 'running', pct: 0, expectedMs: downloaded ? 8000 : 90000 } });
            try {
              await device.loadModel(modelKey, kind, p => set(x => ({ load: { ...x.load, pct: Math.round(p * 100) } })));
            } catch (err) {
              set(x => ({ phase: 'error', load: { ...x.load, status: 'error' }, note: err.message, noteKind: 'error' }));
              return;
            }
            set(x => ({ load: { ...x.load, status: 'done', pct: 100 } }));
          }
        }

        // spend credits now that the model is ready to answer
        const cost = turnMode === 'build' ? BUILD_COST : (EFFORT_SETTINGS[effortLevel] || EFFORT_SETTINGS.Balanced).cost;
        setUsageState(s => spend(s, cost));

        const prompt = buildMessages(history, modelKey, effortLevel, turnMode);
        const earlier = prompt.sent - 1;
        const steps =
          turnMode === 'build'
            ? [...(lastUser?.files || []).map(f => `Reading ${f.name}`), 'Reading your request', 'Applying the Shinebase design rules']
            : [
                ...(lastUser?.files || []).map(f => `Reading ${f.name}`),
                earlier > 0 ? `Reading ${earlier} earlier ${earlier === 1 ? 'message' : 'messages'}` : null,
                'Reading your message'
              ].filter(Boolean);
        const started = performance.now();
        set({ phase: 'thinking', steps });

        const stream = useDevice
          ? device.streamReply(prompt.messages, {
              temperature: turnMode === 'build' ? 0.4 : m.temperature,
              maxTokens: prompt.maxTokens
            })
          : turnMode === 'build'
            ? preview.buildReply(lastUser.content, firstPrompt)
            : preview.chatReply(lastUser.content, m.name);

        let text = '';
        let frame = 0;
        const flush = () => {
          frame = 0;
          set({ content: text });
        };
        try {
          for await (const piece of stream) {
            if (!text) set({ phase: 'writing', thinkSeconds: (performance.now() - started) / 1000 });
            text += piece;
            if (!frame) frame = requestAnimationFrame(flush);
          }
        } finally {
          if (frame) cancelAnimationFrame(frame);
        }
        setThreads(ts => {
          const t = ts[threadId];
          if (!t) return ts;
          const version =
            t.messages.filter(x => x.role === 'assistant' && x.id !== botId && x.version).length + 1;
          return {
            ...ts,
            [threadId]: {
              ...t,
              messages: t.messages.map(x =>
                x.id === botId
                  ? {
                      ...x,
                      content: text,
                      phase: x.stopped ? 'stopped' : 'done',
                      thinkSeconds: x.thinkSeconds ?? (performance.now() - started) / 1000,
                      version: turnMode === 'build' && splitBuild(text).html ? version : undefined,
                      note: text ? x.note : 'No reply came back. Try asking in a different way.'
                    }
                  : x
              )
            }
          };
        });
      } catch (err) {
        console.error(err);
        set(x => ({
          phase: x.content ? 'done' : 'error',
          note: 'The reply stopped because of an error. Use Regenerate or send your message again.',
          noteKind: 'error'
        }));
      } finally {
        setBusy(false);
      }
    },
    [settings.engine, updateMessage]
  );

  // ---------- composer ----------
  const minCost = mode === 'build' ? BUILD_COST : 1;
  const blocked = blockedBy(usageState, minCost, now);

  const onSend = (text, { attachments, model: picked }) => {
    if (busy || blockedBy(readUsage(), minCost)) return;
    const modelKey = picked?.key && MODELS[picked.key] ? picked.key : model;
    if (modelKey !== model) {
      setModel(modelKey);
      save('model', modelKey);
    }
    const files = attachments
      .map(name => ({ name, text: fileStore.current.get(name) }))
      .filter(f => f.text != null);
    attachments.forEach(name => fileStore.current.delete(name));
    const user = { id: uid(), role: 'user', content: text, files };
    const expanded = text.startsWith('/') ? expandCommand(text, mode === 'build' ? BUILD_COMMANDS : COMMANDS) : undefined;
    if (expanded) user.sent = expanded;

    let threadId = currentId;
    let history;
    let firstPrompt;
    if (!thread) {
      threadId = uid();
      const title = (text || files[0]?.name || (mode === 'build' ? 'New build' : 'New chat')).replace(/\s+/g, ' ').slice(0, 52);
      history = [user];
      setThreads(ts => ({
        ...ts,
        [threadId]: { id: threadId, mode, title, firstPrompt: text, messages: history, updatedAt: Date.now() }
      }));
      setCurrent(c => ({ ...c, [mode]: threadId }));
    } else {
      history = [...messages.filter(x => x.phase !== 'error' || x.content), user];
      firstPrompt = thread.firstPrompt;
    }
    runTurn({ threadId, history, modelKey, effortLevel: effort, turnMode: mode, firstPrompt });
    if (window.innerWidth <= 900) setSidebar(false);
  };

  const onAttach = () =>
    new Promise(resolve => {
      const input = fileInput.current;
      input.value = '';
      const cleanup = () => {
        input.removeEventListener('change', done);
        input.removeEventListener('cancel', cancel);
      };
      const done = async () => {
        cleanup();
        const names = [];
        for (const file of input.files) {
          if (file.size > 2_000_000) continue;
          let t = await file.text();
          if (t.length > MAX_FILE_CHARS) t = `${t.slice(0, MAX_FILE_CHARS)}\n[…file cut off here, it was too long…]`;
          fileStore.current.set(file.name, t);
          names.push(file.name);
        }
        resolve(names);
      };
      const cancel = () => {
        cleanup();
        resolve([]);
      };
      input.addEventListener('change', done);
      input.addEventListener('cancel', cancel);
      input.click();
    });

  const lastMsg = messages[messages.length - 1];
  const onStop = () => {
    if (lastMsg?.role === 'assistant') updateMessage(currentId, lastMsg.id, { stopped: true });
    if (settings.engine === 'device') device.stop();
    else preview.stop();
  };
  const rerun = () => {
    if (busy || !thread || lastMsg?.role !== 'assistant') return;
    if (blockedBy(readUsage(), minCost)) return;
    runTurn({
      threadId: currentId,
      history: messages.slice(0, -1),
      modelKey: lastMsg.model,
      effortLevel: lastMsg.effort || effort,
      turnMode: mode,
      firstPrompt: messages.filter(x => x.role === 'user').length > 1 ? thread.firstPrompt : undefined
    });
  };

  const switchMode = next => {
    if (busy || next === mode) return;
    setMode(next);
    setActiveVersion(null);
    setWorkspaceOpen(false);
  };
  const newThread = () => {
    if (busy) return;
    setCurrent(c => ({ ...c, [mode]: null }));
    setActiveVersion(null);
    if (window.innerWidth <= 900) setSidebar(false);
  };
  const openThread = id => {
    if (busy) return;
    const t = threads[id];
    if (t?.mode && t.mode !== mode) setMode(t.mode);
    setCurrent(c => ({ ...c, [t?.mode || mode]: id }));
    setActiveVersion(null);
    if (window.innerWidth <= 900) setSidebar(false);
  };
  const deleteThread = id => {
    if (busy && id === currentId) return;
    setThreads(ts => {
      const next = { ...ts };
      delete next[id];
      return next;
    });
    setCurrent(c => ({ chat: c.chat === id ? null : c.chat, build: c.build === id ? null : c.build }));
  };
  const openSettings = (tab = 'general') => {
    setSettingsTab(tab);
    setSettingsOpen(true);
  };

  // ---------- derived ----------
  const modeThreads = useMemo(
    () => Object.values(threads).filter(t => (t.mode || 'chat') === mode).sort((a, b) => b.updatedAt - a.updatedAt),
    [threads, mode]
  );

  const versions = useMemo(
    () => (mode === 'build' ? messages.filter(x => x.role === 'assistant' && x.content && splitBuild(x.content).html) : []),
    [messages, mode]
  );
  const shown = (activeVersion && versions.find(v => v.id === activeVersion)) || versions[versions.length - 1];
  const shownHtml = shown ? splitBuild(shown.content).html : '';
  const shownWriting = Boolean(shown && shown.phase === 'writing');

  const meterItems = useMemo(() => {
    const sys = estimateTokens(systemFor(mode, model, effort));
    let convo = 0;
    let files = 0;
    for (const x of messages) {
      convo += estimateTokens(x.sent || x.content);
      for (const f of x.files || []) files += estimateTokens(f.text || '');
    }
    return [
      { label: 'Conversation', tokens: convo, color: '#688dff' },
      { label: 'Attached files', tokens: files, color: '#3ec8ab' },
      { label: 'Instructions', tokens: sys, color: '#c68fff' },
      {
        label: 'Reply space',
        tokens: mode === 'build' ? BUILD_MAX_TOKENS : (EFFORT_SETTINGS[effort] || EFFORT_SETTINGS.Balanced).maxTokens,
        color: '#ffb254'
      }
    ];
  }, [messages, mode, model, effort]);

  const empty = messages.length === 0;
  const nearLimit = !blocked && (usage.session.pct >= 80 || usage.weekly.pct >= 80);
  const nearPart = usage.weekly.pct >= 80 ? usage.weekly : usage.session;
  const blockedPart = blocked === 'weekly' ? usage.weekly : usage.session;

  const composer = blocked ? (
    <div className="limit-card" role="status">
      <HugeiconsIcon icon={Alert02Icon} size={20} strokeWidth={1.8} />
      <div>
        <p className="limit-card__title">
          {blocked === 'weekly' ? 'You’ve reached your weekly limit' : 'You’ve reached your 5-hour limit'}
        </p>
        <p className="limit-card__text">
          {mode === 'build' ? `A Shinebase build needs ${BUILD_COST} credits. ` : ''}
          Your limit resets {blockedPart.resetAt ? resetTime(blockedPart.resetAt) : 'soon'}.
        </p>
      </div>
      <button type="button" className="btn btn--quiet" onClick={() => openSettings('usage')}>
        View usage
      </button>
    </div>
  ) : (
    <PromptBar
      key={mode}
      placeholder={mode === 'build' ? (empty ? 'Describe the website you want' : 'Ask for a change') : empty ? 'Ask anything' : 'Reply to ShinelightAI'}
      sources={[{ key: 'files', name: 'Text files', description: '.txt, .md, code or CSV', icon: Attachment01Icon, attach: true }]}
      commands={mode === 'build' ? BUILD_COMMANDS : COMMANDS}
      models={MODEL_LIST}
      defaultModel={model}
      onModelChange={k => {
        setModel(k);
        save('model', k);
      }}
      efforts={mode === 'build' ? [] : EFFORTS}
      defaultEffort={effort}
      onEffortChange={e => {
        setEffort(e);
        save('effort', e);
      }}
      busy={busy}
      onSend={onSend}
      onStop={onStop}
      onAttach={onAttach}
      background="var(--composer)"
      color="var(--ink)"
      menuBackground="var(--surface)"
      sparkColor={MODELS[model].light}
      width={mode === 'build' && !empty ? 480 : 760}
      radius={24}
      maxRows={8}
    />
  );

  const limitLine = nearLimit ? (
    <p className="limit-line" role="status">
      You’ve used {nearPart.pct}% of your {nearPart === usage.weekly ? 'weekly' : '5-hour'} limit. {formatReset(nearPart.resetAt, now)}.
    </p>
  ) : null;

  return (
    <div
      className="app"
      data-sidebar={sidebar ? 'open' : 'closed'}
      data-mode={mode}
      data-empty={empty ? '' : undefined}
      style={{ '--light': MODELS[model].light }}
    >
      <input
        ref={fileInput}
        type="file"
        multiple
        hidden
        accept=".txt,.md,.markdown,.csv,.json,.js,.jsx,.ts,.tsx,.py,.html,.css,.java,.c,.cpp,.h,.cs,.go,.rs,.rb,.php,.sh,.sql,.yaml,.yml,.xml,.lua,text/*"
      />

      <Sidebar
        mode={mode}
        threads={modeThreads}
        currentId={currentId}
        busy={busy}
        usage={usage}
        now={now}
        onNew={newThread}
        onOpen={openThread}
        onDelete={deleteThread}
        onClose={() => setSidebar(false)}
        onSettings={() => openSettings('general')}
        onUsage={() => openSettings('usage')}
      />
      <button type="button" className="scrim" aria-label="Close sidebar" tabIndex={-1} onClick={() => setSidebar(false)} />

      <main className="main">
        <header className="topbar">
          <button
            type="button"
            className="icon-btn topbar__toggle"
            aria-label="Open sidebar"
            title="Open sidebar"
            onClick={() => setSidebar(true)}
          >
            <HugeiconsIcon icon={SidebarLeftIcon} size={20} strokeWidth={1.8} />
          </button>
          <div className="mode-tabs" role="tablist" aria-label="Mode">
            <button type="button" role="tab" aria-selected={mode === 'chat'} onClick={() => switchMode('chat')} disabled={busy && mode !== 'chat'}>
              <HugeiconsIcon icon={BubbleChatIcon} size={16} strokeWidth={1.8} />
              Chat
            </button>
            <button type="button" role="tab" aria-selected={mode === 'build'} onClick={() => switchMode('build')} disabled={busy && mode !== 'build'}>
              <HugeiconsIcon icon={SourceCodeIcon} size={16} strokeWidth={1.8} />
              Shinebase
            </button>
          </div>
          {settings.engine === 'preview' ? (
            <button type="button" className="engine-pill" onClick={() => openSettings('engine')} title="Change the model engine">
              Preview
            </button>
          ) : null}
          <span className="topbar__spacer" />
          <ContextMeter
            title="Model memory"
            limit={CONTEXT_WINDOW}
            items={meterItems}
            segments={40}
            surfaceColor="var(--surface)"
            color="var(--ink)"
            width={300}
            radius={18}
            className="topbar__meter"
          />
        </header>

        {empty ? (
          <section className="welcome">
            <Logo size={44} />
            <h1>{mode === 'build' ? 'What should we build?' : 'How can I help today?'}</h1>
            {mode === 'build' ? (
              <p className="welcome__sub">Shinebase writes a complete website as one HTML file you can preview, edit and download.</p>
            ) : null}
            <div className="composer composer--center">
              <div className="lit">{composer}</div>
              {limitLine}
            </div>
            <div className="suggestions">
              {mode === 'build'
                ? BUILD_SUGGESTIONS.map(s => (
                    <button key={s} type="button" className="suggestion" disabled={Boolean(blocked)} onClick={() => onSend(s, { attachments: [] })}>
                      {s}
                    </button>
                  ))
                : CHAT_SUGGESTIONS.map(s => (
                    <button
                      key={s.text}
                      type="button"
                      className="suggestion"
                      disabled={Boolean(blocked)}
                      onClick={() => onSend(s.text, { attachments: [], model: MODELS[s.model] })}
                    >
                      <span className="suggestion__model" style={{ '--light': MODELS[s.model].light }}>
                        <span className="model-dot" />
                        {MODELS[s.model].name}
                      </span>
                      {s.text}
                    </button>
                  ))}
            </div>
          </section>
        ) : (
          <div className="stage">
            <div className="conversation">
              <div
                className="thread"
                ref={threadRef}
                onScroll={e => {
                  const el = e.currentTarget;
                  stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
                }}
                onClick={copyCode}
              >
                <div className="thread__inner">
                  {messages.map(x =>
                    x.role === 'user' ? (
                      <UserMessage key={x.id} msg={x} />
                    ) : (
                      <AssistantMessage
                        key={x.id}
                        msg={x}
                        mode={mode}
                        gate={gateFor === x.id}
                        onGate={d => gateResolve.current?.(d)}
                        onRetry={rerun}
                        onRegenerate={rerun}
                        isLast={x === lastMsg}
                        busy={busy}
                        activeVersion={shown?.id === x.id}
                        onOpenVersion={id => {
                          setActiveVersion(id);
                          setWorkspaceOpen(true);
                        }}
                      />
                    )
                  )}
                </div>
              </div>
              <div className="composer">
                {limitLine}
                {composer}
                <p className="disclaimer">
                  {settings.engine === 'preview'
                    ? 'Preview mode shows sample replies. Turn on real models in Settings.'
                    : 'ShinelightAI models are small and can make mistakes. Check important facts.'}
                </p>
              </div>
            </div>
            {mode === 'build' ? (
              <Workspace
                key={currentId}
                html={shownHtml}
                writing={shownWriting}
                version={shown?.version}
                total={versions.filter(v => v.version).length}
                open={workspaceOpen}
                onClose={() => setWorkspaceOpen(false)}
              />
            ) : null}
          </div>
        )}
      </main>

      <SettingsDialog
        open={settingsOpen}
        tab={settingsTab}
        onTab={setSettingsTab}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onSettings={patch => setSettings(s => ({ ...s, ...patch }))}
        usage={usage}
        now={now}
        onResetUsage={() => setUsageState(resetUsage())}
      />
    </div>
  );
}

async function copyCode(e) {
  const btn = e.target.closest('[data-copy]');
  if (!btn) return;
  const code = btn.closest('.codeblock')?.querySelector('code')?.textContent ?? '';
  try {
    await navigator.clipboard.writeText(code);
    btn.textContent = 'Copied';
  } catch {
    btn.textContent = 'Select to copy';
  }
  setTimeout(() => (btn.textContent = 'Copy'), 1500);
}

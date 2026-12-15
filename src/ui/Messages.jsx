import { useMemo, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Attachment01Icon,
  Copy01Icon,
  Download04Icon,
  RefreshIcon,
  SourceCodeIcon,
  Tick02Icon
} from '@hugeicons/core-free-icons';
import AgentGate from '../components/AgentGate.jsx';
import CallChip from '../components/CallChip.jsx';
import ThoughtLine from '../components/ThoughtLine.jsx';
import { MODELS } from '../config/models.js';
import { renderMarkdown, splitBuild } from '../lib/markdown.js';

const CHIP = { surfaceColor: 'var(--surface)', color: 'var(--ink)' };

function CopyButton({ text, label = 'Copy reply' }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="icon-btn"
      aria-label={done ? 'Copied' : label}
      title={done ? 'Copied' : 'Copy'}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        } catch {
          /* clipboard blocked */
        }
      }}
    >
      <HugeiconsIcon icon={done ? Tick02Icon : Copy01Icon} size={17} strokeWidth={1.8} />
    </button>
  );
}

export function UserMessage({ msg }) {
  return (
    <div className="turn turn--user">
      {msg.files?.length ? (
        <div className="user-files">
          {msg.files.map(f => (
            <span className="user-file" key={f.name}>
              <HugeiconsIcon icon={Attachment01Icon} size={14} strokeWidth={1.8} />
              {f.name}
            </span>
          ))}
        </div>
      ) : null}
      {msg.content ? <div className="bubble">{msg.content}</div> : null}
    </div>
  );
}

function Prose({ text, streaming }) {
  const html = useMemo(() => (text ? renderMarkdown(text) : ''), [text]);
  if (!html) return null;
  return <div className="prose" dangerouslySetInnerHTML={{ __html: html + (streaming ? '<span class="cursor"></span>' : '') }} />;
}

export function AssistantMessage({ msg, mode, gate, onGate, onRetry, onRegenerate, isLast, busy, onOpenVersion, activeVersion }) {
  const model = MODELS[msg.model];
  const writing = msg.phase === 'writing';
  const finished = msg.phase === 'done' || msg.phase === 'stopped';
  const showThought = ['thinking', 'writing', 'done', 'stopped'].includes(msg.phase);
  const build = mode === 'build' ? splitBuild(msg.content || '') : null;
  const lines = build?.html ? build.html.split('\n').length : 0;

  return (
    <div className="turn turn--bot" style={{ '--light': model?.light }}>
      <div className="bot-meta">
        <span className="model-dot" />
        {mode === 'build' ? `Shinebase with ${model?.name}` : model?.name}
      </div>

      {msg.files?.map(f => (
        <div className="chip-row" key={f.name}>
          <CallChip icon="file" name="Read" argument={f.name} status="done" expectedMs={400} showTimer={false} {...CHIP} />
        </div>
      ))}

      {gate ? (
        <div className="gate-row">
          <AgentGate
            title={`Download ${model.name}?`}
            description={`${model.name} runs privately on this device. It needs a one-time download of ${model.size}, kept in this browser for next time.`}
            icon={
              <span className="gate-icon">
                <HugeiconsIcon icon={Download04Icon} size={26} strokeWidth={1.8} />
              </span>
            }
            folderColor={model.light}
            showScope={false}
            reversible={false}
            surfaceColor="var(--surface)"
            color="var(--ink)"
            width={392}
            onDecision={onGate}
          />
        </div>
      ) : null}

      {msg.load ? (
        <div className="chip-row">
          <CallChip
            icon={<HugeiconsIcon icon={Download04Icon} size={15} strokeWidth={1.8} />}
            name={msg.load.status === 'done' ? 'Started' : msg.load.status === 'error' ? 'Couldn’t start' : 'Starting'}
            argument={msg.load.status === 'running' && msg.load.pct > 0 ? `${model.name}  ${msg.load.pct}%` : model.name}
            status={msg.load.status}
            expectedMs={msg.load.expectedMs}
            onRetry={msg.load.status === 'error' ? onRetry : undefined}
            {...CHIP}
          />
        </div>
      ) : null}

      {showThought ? (
        <div className="thought-row">
          <ThoughtLine
            working={msg.phase === 'thinking'}
            elapsed={msg.phase === 'thinking' ? undefined : msg.thinkSeconds}
            steps={msg.steps || []}
            label={mode === 'build' ? 'Planning the site…' : 'Thinking…'}
            doneLabel={mode === 'build' ? 'Planned in' : ''}
            fontSize={14}
            color="var(--muted)"
            glyphColor={model?.light}
          />
        </div>
      ) : null}

      {mode === 'build' ? (
        <>
          <Prose text={build.before} streaming={writing && !build.html} />
          {build.html ? (
            <div className="chip-row">
              {writing && !build.complete ? (
                <CallChip
                  icon={<HugeiconsIcon icon={SourceCodeIcon} size={15} strokeWidth={1.8} />}
                  name="Writing"
                  argument={`index.html  ${lines} lines`}
                  status="running"
                  expectedMs={6000}
                  {...CHIP}
                />
              ) : (
                <button
                  type="button"
                  className="version-card"
                  data-active={activeVersion ? '' : undefined}
                  onClick={() => onOpenVersion(msg.id)}
                >
                  <span className="version-card__icon">
                    <HugeiconsIcon icon={SourceCodeIcon} size={18} strokeWidth={1.8} />
                  </span>
                  <span className="version-card__text">
                    <span className="version-card__name">index.html</span>
                    <span className="version-card__meta">
                      Version {msg.version}, {lines} lines
                    </span>
                  </span>
                  <span className="version-card__action">{activeVersion ? 'Showing' : 'Open'}</span>
                </button>
              )}
            </div>
          ) : null}
          <Prose text={build.after} streaming={writing && build.complete} />
        </>
      ) : (
        <Prose text={msg.content} streaming={writing} />
      )}

      {msg.note ? <p className={`note${msg.noteKind === 'error' ? ' note--error' : ''}`}>{msg.note}</p> : null}

      {finished && msg.content ? (
        <div className="bot-actions">
          <CopyButton text={mode === 'build' && build.html ? build.html : msg.content} label={mode === 'build' ? 'Copy code' : 'Copy reply'} />
          {isLast ? (
            <button
              type="button"
              className="icon-btn"
              aria-label={mode === 'build' ? 'Rebuild' : 'Regenerate reply'}
              title={mode === 'build' ? 'Rebuild' : 'Regenerate'}
              disabled={busy}
              onClick={onRegenerate}
            >
              <HugeiconsIcon icon={RefreshIcon} size={17} strokeWidth={1.8} />
            </button>
          ) : null}
          {msg.phase === 'stopped' ? <span className="stopped">Stopped</span> : null}
        </div>
      ) : null}
    </div>
  );
}

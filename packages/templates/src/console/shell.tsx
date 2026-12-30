'use client';

import type { PortfolioContent } from '@folix/schema';
import { type FormEvent, type KeyboardEvent, useId, useLayoutEffect, useRef, useState } from 'react';

import { completeCommand, listTools, runCommand } from './commands';
import { useSession } from './session';
import { DIM, FOCUS, RULE } from './style';

type Entry = { id: number; input: string; lines: readonly string[] };

/** More than this and the oldest scrolls away for good. */
const MOST_ENTRIES = 12;

/**
 * The last prompt of the page, and it works. A few commands lead around the page and look things
 * up in it. The buttons under it are the same commands, for thumbs and for people who do not type
 * at terminals.
 */
export function Shell({ content }: { content: PortfolioContent }) {
  const { setTool } = useSession();
  const [input, setInput] = useState('');
  const [entries, setEntries] = useState<readonly Entry[]>([]);
  const [back, setBack] = useState(0);
  const count = useRef(0);
  const field = useRef<HTMLInputElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const hintId = useId();
  const said = entries.map((entry) => entry.input);
  const [tool] = listTools(content);
  const samples = ['help', 'ls projects', ...(tool ? [`grep ${tool}`] : [])];

  useLayoutEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [entries]);

  function run(command: string) {
    const { lines, effect } = runCommand(command, content);
    setInput('');
    setBack(0);
    if (effect?.type === 'clear') return setEntries([]);
    count.current += 1;
    const entry = { id: count.current, input: command.trim(), lines };
    setEntries((all) => [...all, entry].slice(-MOST_ENTRIES));
    setTool(effect?.type === 'grep' ? effect.tool : null);
    if (effect?.type === 'go') window.location.hash = effect.id;
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    run(input);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    // Tab finishes a word, and moves on as usual when there is nothing to finish.
    if (event.key === 'Tab' && !event.shiftKey && input.trim() !== '') {
      const done = completeCommand(input, content);
      if (done === input) return;
      event.preventDefault();
      setInput(done);
    }
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    event.preventDefault();
    const next = Math.min(said.length, Math.max(0, back + (event.key === 'ArrowUp' ? 1 : -1)));
    setBack(next);
    setInput(next === 0 ? '' : (said[said.length - next] ?? ''));
  }

  return (
    <div className="mt-8">
      <div
        ref={log}
        role="log"
        aria-label="Output"
        className="max-h-72 space-y-3 overflow-y-auto [scrollbar-width:thin]"
      >
        {entries.map((entry) => (
          <div
            key={entry.id}
            className="animate-in duration-150 fade-in slide-in-from-bottom-1 motion-reduce:animate-none"
          >
            <p className={DIM}>
              <span className="text-(--t-accent-text)">$</span> {entry.input}
            </p>
            {entry.lines.map((line, index) => (
              <p key={index} className="whitespace-pre-wrap">
                {line}
              </p>
            ))}
          </div>
        ))}
      </div>
      <form
        onSubmit={handleSubmit}
        // A press anywhere on the line lands in the field, as in any terminal.
        onPointerUp={() => field.current?.focus({ preventScroll: true })}
        className={`mt-3 flex cursor-text items-center gap-2 ${DIM}`}
      >
        <span aria-hidden="true" className="text-(--t-accent-text)">
          $
        </span>
        <span className="relative min-w-0 flex-1">
          <input
            ref={field}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={handleKeyDown}
            aria-label="Type a command"
            aria-describedby={hintId}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
            maxLength={120}
            className="peer h-11 w-full bg-transparent text-base text-white caret-(--t-accent) outline-none"
          />
          {/* Until somebody types, the block cursor of a waiting terminal. */}
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute inset-y-0 left-0 flex items-center gap-2 peer-focus:opacity-0 ${input ? 'hidden' : ''}`}
          >
            <span className="inline-block h-4 w-2 animate-caret bg-(--t-accent) motion-reduce:animate-none" />
            this one works, type help
          </span>
        </span>
      </form>
      <p id={hintId} className="sr-only">
        Commands lead around this page. Type help for a list.
      </p>
      <ul className="mt-2 flex flex-wrap gap-2">
        {samples.map((sample) => (
          <li key={sample}>
            <button
              type="button"
              onClick={() => run(sample)}
              className={`min-h-9 rounded-md border px-3 text-xs transition-[color,border-color,translate] duration-150 hover:border-(--t-accent) hover:text-(--t-accent-text) active:translate-y-px pointer-coarse:min-h-11 ${RULE} ${DIM} ${FOCUS}`}
            >
              {sample}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

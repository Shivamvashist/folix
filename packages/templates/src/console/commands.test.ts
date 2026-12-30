import { createDemoContent, setSectionVisibility } from '@folix/schema';
import { describe, expect, it } from 'vitest';

import { toAnchorId } from '../parts';
import { completeCommand, runCommand } from './commands';

const content = createDemoContent();
const project = content.projects[0];
const tool = project?.stack[0] ?? '';

describe('runCommand', () => {
  it('says who this is in the words of the owner', () => {
    expect(runCommand('whoami', content).lines[0]).toBe(content.basics.name);
  });

  it('opens a project by number and by part of its name', () => {
    const effect = { type: 'go', id: toAnchorId('work', project?.id ?? '') };
    expect(runCommand('open 1', content).effect).toEqual(effect);
    expect(runCommand(`OPEN ${project?.title.text.slice(0, 5)}`, content).effect).toEqual(effect);
  });

  it('takes a section the way people type it, and not a hidden one', () => {
    expect(runCommand('cat about.md', content).effect).toEqual({ type: 'go', id: 'about' });
    expect(runCommand('cd ./projects/', content).effect).toEqual({ type: 'go', id: 'projects' });
    const hidden = setSectionVisibility(content, 'projects', false);
    expect(runCommand('cat projects', hidden).effect).toBeUndefined();
    expect(runCommand('open 1', hidden).effect).toBeUndefined();
  });

  it('finds a tool wherever it is used, in any case', () => {
    const reply = runCommand(`grep ${tool.toUpperCase()}`, content);
    expect(reply.effect).toEqual({ type: 'grep', tool: tool.toLowerCase() });
    expect(reply.lines.join()).toContain(project?.title.text);
  });

  it('answers anything else without doing anything', () => {
    for (const input of [
      'make coffee',
      'open nothing-like-this',
      'grep',
      'cat',
      'sudo rm -rf /',
      '__proto__',
    ]) {
      const reply = runCommand(input, content);
      expect(reply.effect).toBeUndefined();
      expect(reply.lines.length).toBeGreaterThan(0);
    }
    expect(runCommand('   ', content)).toEqual({ lines: [] });
  });
});

describe('completeCommand', () => {
  it('finishes a command and what it works on', () => {
    expect(completeCommand('who', content)).toBe('whoami ');
    expect(completeCommand('cat exp', content)).toBe('cat experience');
    expect(completeCommand(`grep ${tool.slice(0, 3).toLowerCase()}`, content).toLowerCase()).toContain(
      'grep ',
    );
  });

  it('stops where there is more than one way on, and leaves the rest alone', () => {
    expect(completeCommand('c', content)).toBe('c');
    expect(completeCommand('nope', content)).toBe('nope');
    expect(completeCommand('', content)).toBe('');
  });
});

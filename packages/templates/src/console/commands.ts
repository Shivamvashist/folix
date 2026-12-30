import type { PortfolioContent, SectionId } from '@folix/schema';

import { getFirstName, getVisibleSections, toAnchorId, toToolKey } from '../parts';

/** What a command does to the page, besides what it prints. */
type Effect = { type: 'go'; id: string } | { type: 'grep'; tool: string } | { type: 'clear' };

export type Reply = { lines: readonly string[]; effect?: Effect };

const HELP = [
  'ls               what is on this page',
  'cat <section>    go to a section',
  'open <project>   go to a project, by number or name',
  'grep <tool>      find a tool everywhere',
  'whoami           who this is',
  'contact          write a message',
  'clear            wipe this screen',
];
const COMMANDS = ['help', 'ls', 'cat', 'open', 'grep', 'whoami', 'contact', 'clear'] as const;

/**
 * Answers one line typed at Console's prompt. It only ever prints what the owner wrote: a command
 * that finds nothing says so.
 */
export function runCommand(input: string, content: PortfolioContent): Reply {
  const [name = '', ...rest] = input.trim().split(/\s+/);
  const argument = rest.join(' ');
  switch (name.toLowerCase()) {
    case '':
      return { lines: [] };
    case 'help':
    case 'man':
    case '?':
      return { lines: HELP };
    case 'ls':
      return listPage(content, argument);
    case 'cat':
    case 'cd':
      return openSection(content, argument);
    case 'open':
      return openProject(content, argument);
    case 'grep':
      return findTool(content, argument);
    case 'whoami': {
      const { name: who, role, location } = content.basics;
      return { lines: [who, role, location].filter((line) => line.trim() !== '') };
    }
    case 'contact':
      return openSection(content, 'contact');
    case 'clear':
      return { lines: [], effect: { type: 'clear' } };
    case 'sudo':
      return { lines: [`Nice try. Only ${getFirstName(content.basics.name) || 'the owner'} has root here.`] };
    case 'rm':
      return { lines: ['Everything is still here.'] };
    case 'exit':
    case 'quit':
    case ':q':
    case ':q!':
    case ':wq':
      return { lines: ['There is no way out. There is a contact section, though.'] };
    default:
      return { lines: [`${name}: command not found. Try help.`] };
  }
}

/** Finishes the word being typed, as far as there is only one way to finish it. */
export function completeCommand(input: string, content: PortfolioContent): string {
  const [name = '', ...rest] = input.trimStart().split(/\s+/);
  if (rest.length === 0) return finish(name, COMMANDS, ' ') ?? input;
  const typed = rest.join(' ');
  const options: Record<string, readonly string[]> = {
    cat: getVisibleSections(content),
    cd: getVisibleSections(content),
    open: content.projects.map((project) => project.title.text),
    grep: listTools(content),
  };
  const done = finish(typed, options[name.toLowerCase()] ?? [], '');
  return done ? `${name} ${done}` : input;
}

function finish(typed: string, options: readonly string[], after: string): string | null {
  const matches = options.filter((option) => option.toLowerCase().startsWith(typed.toLowerCase()));
  const [first] = matches;
  if (!first || typed === '') return null;
  if (matches.length === 1) return `${first}${after}`;
  let shared = first.length;
  for (const match of matches) {
    while (!match.toLowerCase().startsWith(first.slice(0, shared).toLowerCase())) shared -= 1;
  }
  return first.slice(0, shared);
}

function listPage(content: PortfolioContent, argument: string): Reply {
  if (argument.replace(/\W/g, '').toLowerCase() !== 'projects') {
    return {
      lines: [
        getVisibleSections(content)
          .map((id) => `${id}/`)
          .join('  '),
      ],
    };
  }
  if (content.projects.length === 0) return { lines: ['projects/ is empty.'] };
  return {
    lines: content.projects.map(({ title, year }, index) =>
      [String(index + 1), title.text.trim() || 'untitled', year].filter(Boolean).join('  '),
    ),
  };
}

function openSection(content: PortfolioContent, argument: string): Reply {
  // `cat about.md` and `cd projects/` are how people type it.
  const wanted = argument
    .toLowerCase()
    .replace(/^\.?\//, '')
    .replace(/(\.\w+|\/)$/, '');
  const id = getVisibleSections(content).find((section: SectionId) => section === wanted);
  if (id) return { lines: [`Opening ${id}.`], effect: { type: 'go', id } };
  return { lines: [wanted ? `${wanted}: no such section. Try ls.` : 'Which one? Try ls.'] };
}

function openProject(content: PortfolioContent, argument: string): Reply {
  const wanted = argument.toLowerCase();
  if (wanted === '') return { lines: ['Which one? Try ls projects.'] };
  const project =
    content.projects[Number(wanted) - 1] ??
    content.projects.find(({ title }) => title.text.toLowerCase().includes(wanted));
  const isShown = getVisibleSections(content).includes('projects');
  if (!project || !isShown) return { lines: [`${argument}: no such project. Try ls projects.`] };
  return {
    lines: [`Opening ${project.title.text}.`],
    effect: { type: 'go', id: toAnchorId('work', project.id) },
  };
}

function findTool(content: PortfolioContent, argument: string): Reply {
  if (argument === '') return { lines: ['Find what? For example: grep react.'] };
  const tool = toToolKey(argument);
  const sections = getVisibleSections(content);
  const has = (stack: readonly string[]) => stack.some((item) => toToolKey(item) === tool);
  const found = [
    ...(sections.includes('projects') ? content.projects : [])
      .filter(({ stack }) => has(stack))
      .map(({ title }) => `projects/    ${title.text}`),
    ...(sections.includes('experience') ? content.experience : [])
      .filter(({ stack }) => has(stack))
      .map(({ role, company }) => `experience/  ${[role, company].filter(Boolean).join(', ')}`),
    ...(sections.includes('skills') ? content.skills : [])
      .filter(({ items }) => has(items))
      .map(({ group }) => `skills/      ${group}`),
  ];
  if (found.length === 0) return { lines: [`${argument}: nothing found.`] };
  return { lines: found, effect: { type: 'grep', tool } };
}

/** Every tool a visitor can see on the page, once. */
export function listTools(content: PortfolioContent): string[] {
  const sections = getVisibleSections(content);
  const tools = [
    ...(sections.includes('projects') ? content.projects.flatMap(({ stack }) => stack) : []),
    ...(sections.includes('experience') ? content.experience.flatMap(({ stack }) => stack) : []),
    ...(sections.includes('skills') ? content.skills.flatMap(({ items }) => items) : []),
  ].filter((tool) => tool.trim() !== '');
  return [...new Map(tools.map((tool) => [toToolKey(tool), tool.trim()])).values()];
}

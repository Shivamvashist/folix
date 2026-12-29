import type {
  AiText,
  Education,
  Experience,
  Link,
  PortfolioContent,
  Project,
  SectionId,
  SkillGroup,
} from './content';

declare const PUBLIC: unique symbol;

/** Content a visitor may receive. Only `toPublicContent` makes it, so it cannot be skipped. */
export type PublicContent = PortfolioContent & { readonly [PUBLIC]: true };

/**
 * What of a portfolio may leave the server. A public page sends its content to the browser as
 * data, where anyone can read it, so everything the owner does not show is taken out first:
 * hidden sections, items and sections left blank, an email address that is switched off, and the
 * marks that say which words the AI wrote and which are locked.
 *
 * Every field is named here on purpose. A field added to the content later does not compile
 * until someone decides whether visitors may have it.
 */
export function toPublicContent(content: PortfolioContent): PublicContent {
  const { basics, contact } = content;
  const chosen = new Set(content.sections.filter((section) => section.isVisible).map(({ id }) => id));
  const lists = {
    projects: content.projects.map(toPublicProject).filter(hasWords),
    experience: content.experience.map(toPublicExperience).filter(hasWords),
    skills: content.skills.map(toPublicSkills).filter(({ items }) => items.length > 0),
    education: content.education.map(toPublicEducation).filter(hasWords),
  };
  // A section with nothing in it is not shown: its title alone looks like something broke.
  const isEmpty = (id: SectionId) =>
    id === 'about' ? basics.bio.text.trim() === '' : id !== 'contact' && lists[id].length === 0;
  const shown = new Set([...chosen].filter((id) => !isEmpty(id)));
  const showsEmail = shown.has('contact') && contact.showEmail;

  const visible: PortfolioContent = {
    version: content.version,
    basics: {
      name: basics.name,
      role: basics.role,
      headline: toPublicText(basics.headline),
      bio: toPublicText(shown.has('about') ? basics.bio : { ...basics.bio, text: '' }),
      location: basics.location,
      email: showsEmail ? basics.email : '',
      availability: basics.availability,
      links: basics.links.map(toPublicLink),
    },
    projects: shown.has('projects') ? lists.projects : [],
    experience: shown.has('experience') ? lists.experience : [],
    skills: shown.has('skills') ? lists.skills : [],
    education: shown.has('education') ? lists.education : [],
    contact: { showEmail: showsEmail, invitation: shown.has('contact') ? contact.invitation : '' },
    sections: content.sections.map(({ id }) => ({ id, isVisible: shown.has(id) })),
  };
  return visible as PublicContent;
}

/** What is in every item from the start, or is not for reading. */
const NOT_WORDS = new Set(['id', 'stackLabel', 'source', 'locked']);

/** Whether an item says anything at all. */
function hasWords(value: unknown): boolean {
  if (typeof value === 'string') return value.trim() !== '';
  if (Array.isArray(value)) return value.some((item) => hasWords(item));
  if (value === null || typeof value !== 'object') return false;
  return Object.entries(value).some(([key, inner]) => !NOT_WORDS.has(key) && hasWords(inner));
}

function toPublicText({ text }: AiText): AiText {
  return { text, source: 'user', locked: false };
}

function toPublicLink({ id, label, url }: Link): Link {
  return { id, label, url };
}

function toPublicProject(project: Project): Project {
  return {
    id: project.id,
    title: toPublicText(project.title),
    role: project.role,
    year: project.year,
    stackLabel: project.stackLabel,
    stack: project.stack,
    highlights: project.highlights.map(toPublicText),
    subsections: project.subsections.map(({ id, heading, body }) => ({
      id,
      heading,
      body: toPublicText(body),
    })),
    url: project.url,
  };
}

function toPublicExperience(job: Experience): Experience {
  return {
    id: job.id,
    company: job.company,
    role: job.role,
    period: job.period,
    stackLabel: job.stackLabel,
    stack: job.stack,
    highlights: job.highlights.map(toPublicText),
  };
}

function toPublicSkills({ id, group, items }: SkillGroup): SkillGroup {
  return { id, group, items: items.filter((item) => item.trim() !== '') };
}

function toPublicEducation({ id, school, qualification, period }: Education): Education {
  return { id, school, qualification, period };
}

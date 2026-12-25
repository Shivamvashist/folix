import type { AiText, Education, Experience, Link, PortfolioContent, Project, SkillGroup } from './content';

declare const PUBLIC: unique symbol;

/** Content a visitor may receive. Only `toPublicContent` makes it, so it cannot be skipped. */
export type PublicContent = PortfolioContent & { readonly [PUBLIC]: true };

/**
 * What of a portfolio may leave the server. A public page sends its content to the browser as
 * data, where anyone can read it, so everything the owner does not show is taken out first:
 * hidden sections, an email address that is switched off, and the marks that say which words
 * the AI wrote and which are locked.
 *
 * Every field is named here on purpose. A field added to the content later does not compile
 * until someone decides whether visitors may have it.
 */
export function toPublicContent(content: PortfolioContent): PublicContent {
  const { basics, contact } = content;
  const shown = new Set(content.sections.filter((section) => section.isVisible).map(({ id }) => id));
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
    projects: shown.has('projects') ? content.projects.map(toPublicProject) : [],
    experience: shown.has('experience') ? content.experience.map(toPublicExperience) : [],
    skills: shown.has('skills') ? content.skills.map(toPublicSkills) : [],
    education: shown.has('education') ? content.education.map(toPublicEducation) : [],
    contact: { showEmail: showsEmail, invitation: shown.has('contact') ? contact.invitation : '' },
    sections: content.sections.map(({ id, isVisible }) => ({ id, isVisible })),
  };
  return visible as PublicContent;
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
  return { id, group, items };
}

function toPublicEducation({ id, school, qualification, period }: Education): Education {
  return { id, school, qualification, period };
}

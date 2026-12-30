import { z } from 'zod';

/**
 * What the model hands back for a CV. Plain and without lengths, so a long answer is not refused:
 * `to-answers.ts` makes it fit. Every text may be empty, which means "not in the CV".
 */
const text = z.string();

export const cvReplySchema = z.object({
  name: text.describe('Full name of the person.'),
  role: text.describe('Job title of the person: the one under the name, else the title of the latest job.'),
  location: text.describe('City, with region or country if given. Never a street or a postal code.'),
  headline: text.describe(
    'One sentence from the CV that sums up the person, copied. Empty if there is none.',
  ),
  bio: text.describe('The whole summary, profile or objective, copied. Empty if there is none.'),
  email: text,
  links: z
    .array(z.object({ label: text, url: text }))
    .describe(
      'Profiles and sites of the person: GitHub, LinkedIn, portfolio, blog. Not the links of projects.',
    ),
  skills: z
    .array(
      z.object({ group: text.describe('The name of the group in the CV, or empty.'), items: z.array(text) }),
    )
    .describe('Skills in their groups, one skill per item.'),
  experience: z
    .array(
      z.object({
        role: text,
        company: text,
        period: text.describe('As written, such as "Jan 2023 - Present".'),
        tools: z.array(text).describe('Tools named for this job as a list of their own. Else empty.'),
        points: z.array(text).describe('Every point or sentence about the job, whole, in order.'),
      }),
    )
    .describe('Jobs, internships and volunteering, in the order of the CV.'),
  projects: z
    .array(
      z.object({
        title: text,
        year: text,
        url: text,
        tools: z.array(text),
        points: z.array(text).describe('Every point or sentence about the project, whole, in order.'),
      }),
    )
    .describe('Projects, in the order of the CV.'),
  education: z
    .array(
      z.object({
        qualification: text.describe('Degree and subject, or the name of a certificate.'),
        school: text.describe('School, university, or who gave the certificate.'),
        period: text,
      }),
    )
    .describe('Education first, then certificates.'),
});

export type CvReply = z.infer<typeof cvReplySchema>;

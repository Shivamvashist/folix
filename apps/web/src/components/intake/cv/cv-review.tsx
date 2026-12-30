'use client';

import {
  createEmptyEducation,
  createEmptyExperience,
  createEmptyProject,
  type IntakeAnswers,
  LIST_LIMITS,
} from '@folix/schema';
import { Plus } from 'lucide-react';

import { writeAnswer } from '@/components/intake/answers-path';
import {
  ReviewEmpty as Empty,
  ReviewEntry as Entry,
  ReviewField as Field,
} from '@/components/intake/cv/review-parts';
import { ReviewGroup as Group } from '@/components/intake/review-group';
import { Button } from '@/components/ui/button';

type CvReviewProps = {
  answers: IntakeAnswers;
  onChange: (answers: IntakeAnswers) => void;
};

/**
 * Everything read from the CV, laid out to check and correct before anything is written.
 * This step cannot be skipped: what Folix read is shown back to the person first.
 */
export function CvReview({ answers, onChange }: CvReviewProps) {
  function set(path: string, value: string) {
    onChange(writeAnswer(answers, path, value));
  }

  return (
    <div className="space-y-4">
      <Group title="Basics">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" path="name" answers={answers} onChange={set} isRequired />
          <Field label="Role" path="role" answers={answers} onChange={set} isRequired />
          <Field label="City" path="location" answers={answers} onChange={set} />
          <Field label="Contact email" path="email" answers={answers} onChange={set} kind="email" />
        </div>
        <Field label="One-line summary" path="headline" answers={answers} onChange={set} isRequired />
        <Field label="About you" path="bio" answers={answers} onChange={set} isLong />
      </Group>

      <Group title="Links and skills">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="GitHub" path="links.github" answers={answers} onChange={set} />
          <Field label="LinkedIn" path="links.linkedin" answers={answers} onChange={set} />
          <Field label="Website" path="links.website" answers={answers} onChange={set} />
        </div>
        <Field label="Other links, one per line" path="links.more" answers={answers} onChange={set} isLong />
        <Field
          label="Skills, separated by commas"
          path="skills"
          answers={answers}
          onChange={set}
          isLong
          hint="Start a line with a name and a colon to make a group, like “Tools: Figma, Git”."
        />
      </Group>

      <Group
        title="Experience"
        action={
          answers.experience.length < LIST_LIMITS.experience ? (
            <Button
              size="sm"
              variant="ghost"
              onClick={() =>
                onChange({ ...answers, experience: [...answers.experience, createEmptyExperience()] })
              }
            >
              <Plus aria-hidden="true" />
              Add role
            </Button>
          ) : null
        }
      >
        {answers.experience.length === 0 ? (
          <Empty>No roles found. Add one, or skip: you can add them later.</Empty>
        ) : null}
        {answers.experience.map((_, index) => (
          <Entry
            key={index}
            label={`Role ${index + 1}`}
            onRemove={() =>
              onChange({ ...answers, experience: answers.experience.filter((_job, i) => i !== index) })
            }
          >
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Role" path={`experience.${index}.role`} answers={answers} onChange={set} />
              <Field label="Company" path={`experience.${index}.company`} answers={answers} onChange={set} />
              <Field label="When" path={`experience.${index}.period`} answers={answers} onChange={set} />
            </div>
            <Field
              label="What you did, one point per line"
              path={`experience.${index}.highlights`}
              answers={answers}
              onChange={set}
              isLong
            />
            <Field
              label="Tools you used, separated by commas"
              path={`experience.${index}.stack`}
              answers={answers}
              onChange={set}
            />
          </Entry>
        ))}
      </Group>

      <Group
        title="Projects"
        action={
          answers.projects.length < LIST_LIMITS.projects ? (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => onChange({ ...answers, projects: [...answers.projects, createEmptyProject()] })}
            >
              <Plus aria-hidden="true" />
              Add project
            </Button>
          ) : null
        }
      >
        {answers.projects.length === 0 ? (
          <Empty>No projects found. Add your best one: it matters most.</Empty>
        ) : null}
        {answers.projects.map((_, index) => (
          <Entry
            key={index}
            label={`Project ${index + 1}`}
            onRemove={() =>
              onChange({ ...answers, projects: answers.projects.filter((_project, i) => i !== index) })
            }
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Project name" path={`projects.${index}.title`} answers={answers} onChange={set} />
              <Field
                label="Stack, separated by commas"
                path={`projects.${index}.stack`}
                answers={answers}
                onChange={set}
              />
              <Field label="Link" path={`projects.${index}.url`} answers={answers} onChange={set} />
              <Field label="When" path={`projects.${index}.year`} answers={answers} onChange={set} />
            </div>
            <Field
              label="What you did, one point per line"
              path={`projects.${index}.work`}
              answers={answers}
              onChange={set}
              isLong
            />
            <Field
              label="What changed because of it"
              path={`projects.${index}.outcome`}
              answers={answers}
              onChange={set}
            />
          </Entry>
        ))}
      </Group>

      <Group
        title="Education"
        action={
          answers.education.length < LIST_LIMITS.education ? (
            <Button
              size="sm"
              variant="ghost"
              onClick={() =>
                onChange({ ...answers, education: [...answers.education, createEmptyEducation()] })
              }
            >
              <Plus aria-hidden="true" />
              Add education
            </Button>
          ) : null
        }
      >
        {answers.education.length === 0 ? (
          <Empty>Nothing found. Add it here, or leave it off the page.</Empty>
        ) : null}
        {answers.education.map((_, index) => (
          <Entry
            key={index}
            label={`Education ${index + 1}`}
            onRemove={() =>
              onChange({ ...answers, education: answers.education.filter((_item, i) => i !== index) })
            }
          >
            <div className="grid gap-4 sm:grid-cols-3">
              <Field
                label="Qualification"
                path={`education.${index}.qualification`}
                answers={answers}
                onChange={set}
              />
              <Field label="School" path={`education.${index}.school`} answers={answers} onChange={set} />
              <Field label="When" path={`education.${index}.period`} answers={answers} onChange={set} />
            </div>
          </Entry>
        ))}
      </Group>
    </div>
  );
}

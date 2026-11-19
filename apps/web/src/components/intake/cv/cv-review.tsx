'use client';

import { createEmptyExperience, createEmptyProject, type IntakeAnswers } from '@folix/schema';
import { Plus, Trash2 } from 'lucide-react';
import { type ReactNode, useId } from 'react';

import { readAnswer, writeAnswer } from '@/components/intake/answers-path';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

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
        <Field label="Skills, separated by commas" path="skills" answers={answers} onChange={set} />
      </Group>

      <Group
        title="Experience"
        action={
          answers.experience.length < 8 ? (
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
          </Entry>
        ))}
      </Group>

      <Group
        title="Projects"
        action={
          answers.projects.length < 6 ? (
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
    </div>
  );
}

function Group({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="space-y-4 rounded-3xl border border-border bg-card p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-xl font-semibold tracking-tight">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Entry({ label, onRemove, children }: { label: string; onRemove: () => void; children: ReactNode }) {
  return (
    <div className="space-y-4 rounded-2xl bg-muted/60 p-4">
      <div className="flex items-center justify-between">
        <p className="eyebrow">{label}</p>
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label={`Remove ${label.toLowerCase()}`}
          onClick={onRemove}
        >
          <Trash2 aria-hidden="true" />
        </Button>
      </div>
      {children}
    </div>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="text-sm text-muted-foreground">{children}</p>;
}

type FieldProps = {
  label: string;
  path: string;
  answers: IntakeAnswers;
  onChange: (path: string, value: string) => void;
  kind?: 'text' | 'email';
  isLong?: boolean;
  isRequired?: boolean;
};

function Field({
  label,
  path,
  answers,
  onChange,
  kind = 'text',
  isLong = false,
  isRequired = false,
}: FieldProps) {
  const id = useId();
  const value = readAnswer(answers, path);
  const isMissing = isRequired && value.trim() === '';

  return (
    <div className="min-w-0 space-y-2">
      <Label htmlFor={id}>
        {label}
        {isRequired ? <span className="text-destructive"> *</span> : null}
      </Label>
      {isLong ? (
        <textarea
          id={id}
          value={value}
          rows={3}
          onChange={(event) => onChange(path, event.target.value)}
          className="w-full resize-y rounded-xl border border-input bg-card px-3.5 py-2.5 text-sm leading-relaxed outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
        />
      ) : (
        <Input
          id={id}
          type={kind}
          value={value}
          aria-invalid={isMissing || undefined}
          onChange={(event) => onChange(path, event.target.value)}
        />
      )}
    </div>
  );
}

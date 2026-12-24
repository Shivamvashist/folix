'use client';

import {
  IMPORT_BIO_KEY,
  type ImportKey,
  type PortfolioContent,
  type SectionId,
  setShowEmail,
  TEXT_LIMITS,
} from '@folix/schema';

import { ImportEntry } from '@/components/intake/import/import-entry';
import { type EditImport, ImportField } from '@/components/intake/import/import-field';
import { ImportList } from '@/components/intake/import/import-list';
import { ReviewGroup } from '@/components/intake/review-group';
import { Checkbox } from '@/components/ui/checkbox';

type ImportReviewProps = {
  content: PortfolioContent;
  leftOut: readonly ImportKey[];
  onEdit: EditImport;
  onTakenChange: (keys: readonly ImportKey[], isTaken: boolean) => void;
};

/**
 * Everything the source portfolio holds, laid out to check, change and pick from. Nothing is
 * created until the last step, and the source is never touched.
 */
export function ImportReview({ content, leftOut, onEdit, onTakenChange }: ImportReviewProps) {
  const isHidden = (id: SectionId) =>
    content.sections.some((section) => section.id === id && !section.isVisible);
  const field = { content, onEdit };
  const list = { content, leftOut, onEdit, onTakenChange };
  const hasEmail = content.basics.email.trim() !== '';

  return (
    // The scroll margins keep a field reached by keyboard clear of the header and the action bar.
    <div className="space-y-4 [&_:is(input,textarea,button)]:scroll-mt-28 [&_:is(input,textarea,button)]:scroll-mb-32">
      <ReviewGroup title="You">
        <div className="grid gap-4 sm:grid-cols-2">
          <ImportField {...field} path="basics.name" label="Name" limit={TEXT_LIMITS.name} isRequired />
          <ImportField {...field} path="basics.role" label="Role" isRequired />
          <div className="sm:col-span-2">
            <ImportField
              {...field}
              path="basics.headline"
              label="One-line summary"
              limit={TEXT_LIMITS.line}
              isRequired
            />
          </div>
          <ImportField {...field} path="basics.location" label="City" />
          <ImportField {...field} path="basics.availability" label="Availability" />
        </div>
        <ul>
          <ImportEntry
            {...field}
            title="About you"
            detail={content.basics.bio.text || 'Nothing written yet'}
            fields={[{ path: 'basics.bio', label: 'About you', kind: 'long', limit: TEXT_LIMITS.paragraph }]}
            isTaken={!leftOut.includes(IMPORT_BIO_KEY)}
            onTakenChange={(isTaken) => onTakenChange([IMPORT_BIO_KEY], isTaken)}
          />
        </ul>
      </ReviewGroup>

      <ImportList
        {...list}
        list="projects"
        title="Projects"
        noun="project"
        isHiddenAtSource={isHidden('projects')}
      />
      <ImportList
        {...list}
        list="experience"
        title="Experience"
        noun="role"
        isHiddenAtSource={isHidden('experience')}
      />
      <ImportList {...list} list="skills" title="Skills" noun="group" isHiddenAtSource={isHidden('skills')} />
      <ImportList
        {...list}
        list="education"
        title="Education"
        noun="entry"
        isHiddenAtSource={isHidden('education')}
      />
      <ImportList {...list} list="links" title="Links" noun="link" isHiddenAtSource={false} />

      <ReviewGroup title="Contact">
        <div className="grid gap-4 sm:grid-cols-2">
          <ImportField {...field} path="basics.email" label="Email" kind="email" />
          <ImportField {...field} path="contact.invitation" label="Closing line" limit={TEXT_LIMITS.line} />
        </div>
        <label className="flex w-fit cursor-pointer items-center gap-3 text-sm font-medium has-disabled:cursor-not-allowed has-disabled:text-muted-foreground">
          <Checkbox
            checked={content.contact.showEmail && hasEmail}
            disabled={!hasEmail}
            onChange={(event) => {
              const isShown = event.target.checked;
              onEdit((current) => setShowEmail(current, isShown));
            }}
          />
          Show my email on the page
        </label>
      </ReviewGroup>
    </div>
  );
}

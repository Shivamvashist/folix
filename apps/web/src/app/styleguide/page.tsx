import { TEMPLATE_LIST } from '@folix/templates';
import { ArrowRight, FileUp, Lock, PencilLine, Plus } from 'lucide-react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { ThemeSwitch } from '@/components/app/theme-switch';
import { UserAvatar } from '@/components/app/user-avatar';
import { StatTile } from '@/components/dashboard/stat-tile';
import { Container } from '@/components/layout/container';
import { CopyButton } from '@/components/shared/copy-button';
import { IconTile } from '@/components/shared/icon-tile';
import { LinkButton } from '@/components/shared/link-button';
import { Highlight, Note, Struck } from '@/components/shared/marks';
import { PageHeader, SectionHeader } from '@/components/shared/page-header';
import { Panel } from '@/components/shared/panel';
import { StatusPill } from '@/components/shared/status-pill';
import { ThemeToggle } from '@/components/shared/theme-toggle';
import { ChoicePillsDemo } from '@/components/styleguide/choice-pills-demo';
import { ScrollRow } from '@/components/shared/scroll-row';
import { PreviewLoading } from '@/components/templates/preview-loading';
import { TemplatePoster } from '@/components/templates/template-poster';
import { AdminNoticesDemo } from '@/components/styleguide/admin-notices-demo';
import { AddressDemo } from '@/components/styleguide/address-demo';
import { DomainDemo } from '@/components/styleguide/domain-demo';
import { PremiumDemo } from '@/components/styleguide/premium-demo';
import { SelectDemo } from '@/components/styleguide/select-demo';
import { LiveNoteDemo } from '@/components/styleguide/live-note-demo';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ROUTES } from '@/config/routes';
import { env } from '@/env';

export const metadata: Metadata = {
  title: 'Style guide',
  robots: { index: false, follow: false },
};

const COLOR_ROLES = [
  { name: 'background', swatch: 'bg-background' },
  { name: 'card', swatch: 'bg-card' },
  { name: 'muted', swatch: 'bg-muted' },
  { name: 'accent', swatch: 'bg-accent' },
  { name: 'primary', swatch: 'bg-primary' },
  { name: 'brand', swatch: 'bg-brand' },
  { name: 'brand-soft', swatch: 'bg-brand-soft' },
  { name: 'brand-text', swatch: 'bg-brand-text' },
  { name: 'success', swatch: 'bg-success' },
  { name: 'destructive', swatch: 'bg-destructive' },
  { name: 'inverse', swatch: 'bg-inverse' },
  { name: 'sidebar', swatch: 'bg-sidebar' },
  { name: 'pass', swatch: 'bg-pass' },
  { name: 'pass-raised', swatch: 'bg-pass-raised' },
  { name: 'border', swatch: 'bg-border' },
] as const;

/**
 * Every building block of the Folix look on one page, in both themes. Build new screens from
 * these, and add a new block here when one is created. Reference: docs/design/DESIGN-SYSTEM.md
 */
export default function StyleGuidePage() {
  // A workshop page, like the lab. Visitors have no use for it.
  if (env.NODE_ENV === 'production') notFound();

  return (
    <main id="main" className="flex-1 py-12 sm:py-16">
      <Container className="space-y-20">
        <PageHeader
          title={
            <>
              One look, <Highlight>everywhere.</Highlight>
            </>
          }
          description="The pieces every Folix screen is built from. Switch the theme to check both."
          actions={<ThemeToggle className="border border-border" />}
        />

        <section aria-labelledby="sg-colour" className="space-y-5">
          <SectionHeader id="sg-colour" title="Colour roles" meta="globals.css" />
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {COLOR_ROLES.map((role) => (
              <li key={role.name}>
                <div className={`h-16 rounded-2xl border border-border ${role.swatch}`} />
                <p className="mt-2 font-mono text-xs text-muted-foreground">{role.name}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="sg-type" className="space-y-5">
          <SectionHeader id="sg-type" title="Type" meta="4 families" />
          <Panel className="space-y-6">
            <p className="font-display text-display font-semibold">Display</p>
            <p className="font-display text-title font-semibold">Title for a section</p>
            <p className="max-w-2xl text-lead text-muted-foreground">
              Lead paragraph. It sits under a heading and explains it in one or two plain sentences.
            </p>
            <p className="max-w-2xl leading-relaxed">
              Body text in Geist. Plain words, short sentences, sentence case.
            </p>
            <p className="eyebrow">Eyebrow label in Geist Mono</p>
            <p className="note">a handwritten margin note in Caveat</p>
          </Panel>
        </section>

        <section aria-labelledby="sg-marks" className="space-y-5">
          <SectionHeader
            id="sg-marks"
            title="Editing marks"
            description="The brand. One or two per screen, where they mean something."
          />
          <Panel>
            <p className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">
              Your career, <Struck>listed.</Struck> <Highlight>written well.</Highlight>
            </p>
            <Note className="mt-6 -rotate-2">Highlight, Struck and Note</Note>
          </Panel>
        </section>

        <section aria-labelledby="sg-buttons" className="space-y-5">
          <SectionHeader id="sg-buttons" title="Buttons" description="Button acts. LinkButton navigates." />
          <Panel className="space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="brand">
                Brand <ArrowRight aria-hidden="true" />
              </Button>
              <Button>Default</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="destructive">Destructive</Button>
              <Button disabled>Disabled</Button>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button size="lg">Large</Button>
              <Button>Default</Button>
              <Button size="sm">Small</Button>
              <Button size="icon" aria-label="Add">
                <Plus aria-hidden="true" />
              </Button>
              <LinkButton href={ROUTES.home} variant="outline">
                LinkButton
              </LinkButton>
            </div>
          </Panel>
        </section>

        <section aria-labelledby="sg-forms" className="space-y-5">
          <SectionHeader id="sg-forms" title="Form fields" />
          <Panel className="grid max-w-xl gap-5">
            <div className="space-y-2">
              <Label htmlFor="sg-name">Name</Label>
              <Input id="sg-name" placeholder="Your name" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sg-slug">Slug</Label>
              <Input id="sg-slug" defaultValue="Not valid!" aria-invalid aria-describedby="sg-slug-error" />
              <p id="sg-slug-error" className="text-sm text-destructive">
                Use 3 to 30 letters, numbers or hyphens.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge>Badge</Badge>
              <Badge variant="secondary">Secondary</Badge>
              <Badge variant="outline">Outline</Badge>
              <span className="flex items-center gap-1.5 rounded-full bg-brand px-2.5 py-1 text-xs font-semibold text-brand-foreground">
                <Lock aria-hidden="true" className="size-3" />
                Locked
              </span>
            </div>
          </Panel>
        </section>

        <section aria-labelledby="sg-panels" className="space-y-5">
          <SectionHeader
            id="sg-panels"
            title="Panels"
            description="The one container shape. Five tones, optional hover lift."
          />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Panel isInteractive>
              <IconTile icon={PencilLine} />
              <p className="mt-6 font-display text-xl font-semibold tracking-tight">Card, interactive</p>
              <p className="mt-2 text-muted-foreground">Lifts on hover.</p>
            </Panel>
            <Panel tone="muted">
              <IconTile icon={FileUp} className="bg-card" />
              <p className="mt-6 font-display text-xl font-semibold tracking-tight">Muted</p>
              <p className="mt-2 text-muted-foreground">A quiet surface.</p>
            </Panel>
            <Panel tone="brand">
              <p className="font-display text-xl font-semibold tracking-tight">Brand</p>
              <p className="mt-2 opacity-70">The one thing that matters.</p>
            </Panel>
            <Panel tone="inverse">
              <p className="font-display text-xl font-semibold tracking-tight">Inverse</p>
              <p className="mt-2 text-inverse-muted">Dark in both themes.</p>
            </Panel>
            <Panel tone="dashed">
              <IconTile icon={Plus} />
              <p className="mt-6 font-display text-xl font-semibold tracking-tight">Dashed</p>
              <p className="mt-2 text-muted-foreground">An empty slot.</p>
            </Panel>
          </div>
        </section>
        <section aria-labelledby="sg-premium" className="space-y-5">
          <SectionHeader
            id="sg-premium"
            title="Premium"
            description="Foil is on nothing else. It follows the pointer, and drifts by itself without one."
          />
          <PremiumDemo />
          <DomainDemo />
        </section>

        <section aria-labelledby="sg-app" className="space-y-5">
          <SectionHeader
            id="sg-app"
            title="Pieces of the app"
            description="Filters, figures and states, as on the dashboard."
          />
          <Panel className="space-y-6">
            <div className="flex flex-wrap items-center gap-4">
              <ChoicePillsDemo />
              <SelectDemo />
              <ThemeSwitch className="w-56" />
              <UserAvatar name="Shivam" />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <StatusPill state="live" />
              <StatusPill state="draft" />
              <StatusPill state="takenDown" />
              <CopyButton text={ROUTES.home} label="Copy link" />
            </div>
            <LiveNoteDemo />
            <AdminNoticesDemo />
            <AddressDemo />
            <ScrollRow label="templates">
              <ul className="flex w-max gap-2">
                {TEMPLATE_LIST.map((template) => (
                  <li key={template.id} className="rounded-full bg-muted px-4 py-2 text-sm">
                    {template.name}
                  </li>
                ))}
              </ul>
            </ScrollRow>
            <div className="grid max-w-2xl gap-4 sm:grid-cols-2">
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-border">
                <PreviewLoading mark="Aa" />
              </div>
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-border">
                <TemplatePoster templateId="kiln" sizes="20rem" isWaiting />
              </div>
            </div>
            <dl className="grid grid-cols-2 gap-4 lg:grid-cols-3">
              <StatTile label="Visits" value="1.1K" change={9} note="vs the 30 days before" />
              <StatTile label="Messages" value="4" change={-20} note="vs the 30 days before" />
              <StatTile label="Best day" value="0" note="No visits yet" />
            </dl>
          </Panel>
        </section>
      </Container>
    </main>
  );
}

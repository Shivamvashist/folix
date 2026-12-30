import type { TemplateId } from '@folix/schema';
import { eq, sql } from 'drizzle-orm';

import type { Database } from '../client';
import { templateSettings } from '../schema/admin';
import { portfolios } from '../schema/portfolios';
import { type AdminActor, writeAudit } from './admin-audit';

/** The templates an admin has switched off. */
export async function listOffTemplates(db: Database): Promise<string[]> {
  const rows = await db
    .select({ id: templateSettings.templateId })
    .from(templateSettings)
    .where(eq(templateSettings.isLive, false))
    .orderBy(templateSettings.templateId);
  return rows.map((row) => row.id);
}

/** Switches a template on or off. Pages keep their own choice, so switching it on again brings them back. */
export async function setTemplateLive(
  db: Database,
  templateId: TemplateId,
  isLive: boolean,
  by: AdminActor,
): Promise<boolean> {
  return db.transaction(async (tx) => {
    // Only the row that really changes comes back, also when two requests arrive together.
    const rows = await tx
      .insert(templateSettings)
      .values({ templateId, isLive })
      .onConflictDoUpdate({
        target: templateSettings.templateId,
        set: { isLive, updatedAt: sql`now()` },
        setWhere: sql`${templateSettings.isLive} <> ${isLive}`,
      })
      .returning({ createdNow: sql<boolean>`xmax = 0` });
    // A template without a row is on already.
    const hasChanged = rows.length > 0 && !(rows[0]?.createdNow && isLive);
    if (hasChanged) {
      await writeAudit(tx, by, {
        action: isLive ? 'templateSwitchedOn' : 'templateSwitchedOff',
        target: templateId,
      });
    }
    return hasChanged;
  });
}

export type TemplateUse = { id: string; pages: number; livePages: number };

/** How many portfolios chose each template, and how many public pages were published in it. */
export async function countTemplateUse(db: Database): Promise<TemplateUse[]> {
  const { rows } = await db.execute<TemplateUse>(sql`
    select id, count(*) filter (where not is_public)::int as "pages",
      count(*) filter (where is_public)::int as "livePages"
    from (
      select ${portfolios.templateId} as id, false as is_public from ${portfolios}
      union all
      select ${portfolios.publishedSnapshot} ->> 'templateId', true from ${portfolios}
      where ${portfolios.status} = 'published' and ${portfolios.publishedSnapshot} is not null
    ) chosen
    group by id
    order by 2 desc, id
  `);
  return rows;
}

export async function listTemplateSettings(db: Database) {
  return db.select().from(templateSettings);
}

import 'server-only';

import {
  aiCallsSchema,
  aiOverviewSchema,
  aiPriceInputSchema,
  auditListSchema,
  changeSchema,
  dismissReportsInputSchema,
  manifestSchema,
  overviewSchema,
  pageQuerySchema,
  pageStatusInputSchema,
  passInputSchema,
  premiumInterestSchema,
  premiumQuerySchema,
  reportListSchema,
  templateInputSchema,
  templateListSchema,
  userDetailSchema,
  userListSchema,
  userQuerySchema,
  userStatusInputSchema,
} from '@folix/schema/admin';
import { statsQuerySchema } from '@folix/schema/admin-range';
import { z } from 'zod';

import { type AdminEndpoint, defineEndpoint } from '@/server/admin/admin-door';
import {
  dismissReportsFor,
  listReportsAnswer,
  listTemplatesAnswer,
  setModelPrice,
  setPageStatus,
  setTemplateStatus,
  setUserStatus,
} from '@/server/admin/changes';
import { getPremiumAnswer, setUserPass } from '@/server/admin/premium-answers';
import { getUserAnswer, listAuditAnswer, listUsersAnswer } from '@/server/admin/people-answers';
import { getAiOverviewAnswer, getOverviewAnswer, listAiCallsAnswer } from '@/server/admin/stats-answers';

const nothing = z.strictObject({});
/** A part of the path. The door has matched it, so it is there. */
const part = (params: Record<string, string>, name: string) => params[name] ?? '';

/** Everything the admin panel can ask Folix for. */
export const ADMIN_ENDPOINTS: readonly AdminEndpoint[] = [
  defineEndpoint({
    method: 'GET',
    path: '',
    input: nothing,
    output: manifestSchema,
    run: async (_, { scope, now }) => ({
      project: 'folix' as const,
      version: 1 as const,
      features: ['overview', 'ai', 'users', 'templates', 'reports', 'audit', 'premium'],
      scope,
      time: now.toISOString(),
    }),
  }),
  defineEndpoint({
    method: 'GET',
    path: 'overview',
    input: statsQuerySchema,
    output: overviewSchema,
    run: (query, { now }) => getOverviewAnswer(query, now),
  }),
  defineEndpoint({
    method: 'GET',
    path: 'ai',
    input: statsQuerySchema,
    output: aiOverviewSchema,
    run: (query, { now }) => getAiOverviewAnswer(query, now),
  }),
  defineEndpoint({
    method: 'GET',
    path: 'ai/calls',
    input: pageQuerySchema,
    output: aiCallsSchema,
    run: (query) => listAiCallsAnswer(query),
  }),
  defineEndpoint({
    method: 'PUT',
    path: 'ai/prices',
    input: aiPriceInputSchema,
    output: changeSchema,
    run: ({ note, ...price }, { by }) => setModelPrice(price, { ...by, note }),
  }),
  defineEndpoint({
    method: 'GET',
    path: 'users',
    input: userQuerySchema,
    output: userListSchema,
    run: (query) => listUsersAnswer(query),
  }),
  defineEndpoint({
    method: 'GET',
    path: 'users/:userId',
    input: nothing,
    output: userDetailSchema,
    run: (_, { params }) => getUserAnswer(part(params, 'userId')),
  }),
  defineEndpoint({
    method: 'PUT',
    path: 'users/:userId/status',
    input: userStatusInputSchema,
    output: changeSchema,
    run: (change, { params, by }) =>
      setUserStatus(part(params, 'userId'), change.status === 'banned' ? change.reason : null, {
        ...by,
        note: change.note,
      }),
  }),
  defineEndpoint({
    method: 'PUT',
    path: 'users/:userId/pass',
    input: passInputSchema,
    output: changeSchema,
    run: (change, { params, by }) =>
      setUserPass(part(params, 'userId'), change, { ...by, note: change.note }),
  }),
  defineEndpoint({
    method: 'GET',
    path: 'premium',
    input: premiumQuerySchema,
    output: premiumInterestSchema,
    run: ({ days }, { now }) => getPremiumAnswer(days, now),
  }),
  defineEndpoint({
    method: 'PUT',
    path: 'users/:userId/pages/:pageId/status',
    input: pageStatusInputSchema,
    output: changeSchema,
    run: (change, { params, by }) =>
      setPageStatus({ userId: part(params, 'userId'), pageId: part(params, 'pageId') }, change, {
        ...by,
        note: change.note,
      }),
  }),
  defineEndpoint({
    method: 'GET',
    path: 'templates',
    input: nothing,
    output: templateListSchema,
    run: () => listTemplatesAnswer(),
  }),
  defineEndpoint({
    method: 'PUT',
    path: 'templates/:templateId',
    input: templateInputSchema,
    output: changeSchema,
    run: ({ isLive, note }, { params, by }) =>
      setTemplateStatus(part(params, 'templateId'), isLive, { ...by, note }),
  }),
  defineEndpoint({
    method: 'GET',
    path: 'reports',
    input: nothing,
    output: reportListSchema,
    run: () => listReportsAnswer(),
  }),
  defineEndpoint({
    method: 'POST',
    path: 'reports/dismiss',
    input: dismissReportsInputSchema,
    output: changeSchema,
    run: ({ reportIds, note }, { by }) => dismissReportsFor(reportIds, { ...by, note }),
  }),
  defineEndpoint({
    method: 'GET',
    path: 'audit',
    input: pageQuerySchema,
    output: auditListSchema,
    run: (query) => listAuditAnswer(query),
  }),
];

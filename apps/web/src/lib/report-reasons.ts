import type { ReportReason } from '@folix/schema';

/** What each reason is called, to the visitor who reports a page and to the admin who reads it. */
export const REPORT_REASON_LABELS: Record<ReportReason, string> = {
  impersonation: 'Pretends to be someone',
  scam: 'Scam or phishing',
  spam: 'Spam',
  offensive: 'Hateful or offensive',
  other: 'Something else',
};

/** The most harmful first. Orders the queue, and suggests the reason for a takedown. */
export const REASONS_BY_HARM: readonly ReportReason[] = [
  'scam',
  'impersonation',
  'offensive',
  'spam',
  'other',
];

/** Why a page was taken down, said to its owner. */
export const TAKEDOWN_REASON_TEXT: Record<ReportReason, string> = {
  impersonation: 'It appears to use someone else’s name or work.',
  scam: 'It appears to ask people for money, passwords or personal details.',
  spam: 'It appears to be advertising or links, not a portfolio.',
  offensive: 'It appears to contain hateful, abusive or graphic content.',
  other: 'It breaks our terms.',
};

/** Why an account was banned, said to the person. */
export const BAN_REASON_TEXT: Record<ReportReason, string> = {
  impersonation: 'It was used to pretend to be someone else.',
  scam: 'It was used to ask people for money, passwords or personal details.',
  spam: 'It was used for advertising or links, not for portfolios.',
  offensive: 'It was used for hateful, abusive or graphic content.',
  other: 'It was used in a way that breaks our terms.',
};

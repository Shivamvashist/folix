import { FREE_LIMITS, PREMIUM_FEATURES, PREMIUM_LIMITS, PREMIUM_TEMPLATE_IDS } from '@folix/schema';
import type { PremiumFeature } from '@folix/schema';

type FeatureWords = {
  /** In the window, when somebody meets it. */
  title: string;
  line: string;
  /** On the Premium page: what it is called, and what each side gets. */
  name: string;
  free: string;
  premium: string;
};

/** What premium opens, in words. What is really allowed: packages/schema/src/premium.ts. */
export const PREMIUM_WORDS: Readonly<Record<PremiumFeature, FeatureWords>> = {
  templates: {
    title: 'This one is a premium template',
    line: 'Wear it and write in it for as long as you like. A pass puts it online.',
    name: 'Every template',
    free: 'Seven templates, in every colour and font',
    premium: `All of them, with the ${PREMIUM_TEMPLATE_IDS.length} that move the most, and each new one`,
  },
  address: {
    title: 'An address that is all yours',
    line: 'Put your page on your own domain. We set up the security and tell you the two lines to copy.',
    name: 'Your own address',
    free: 'folix/your-name',
    premium: 'your-name.com, or any domain you own',
  },
  badge: {
    title: 'Your name, and nobody else’s',
    line: 'A pass takes “Made with Folix” away from the foot of your page.',
    name: 'No Folix line',
    free: 'A small “Made with Folix” under your page',
    premium: 'Your page and nothing else',
  },
  portfolios: {
    title: 'One page for each kind of job',
    line: `Free has room for ${FREE_LIMITS.portfolios} portfolios. A pass makes room for ${PREMIUM_LIMITS.portfolios}, so each reader gets the version meant for them.`,
    name: 'Room for more',
    free: `${FREE_LIMITS.portfolios} portfolios`,
    premium: `${PREMIUM_LIMITS.portfolios} portfolios, each with its own address`,
  },
  stats: {
    title: 'See three months at once',
    line: 'Your visits have been counted from the first day, so the older ones are there already.',
    name: 'The longer view',
    free: `Visits of the last ${FREE_LIMITS.statsDays} days`,
    premium: `Visits of the last ${PREMIUM_LIMITS.statsDays} days, against the ${PREMIUM_LIMITS.statsDays} before`,
  },
};

/** The order on the Premium page. */
export const PREMIUM_ORDER = PREMIUM_FEATURES;

export const PREMIUM_ANSWERS: readonly { question: string; answer: string }[] = [
  {
    question: 'Will it renew by itself?',
    answer:
      'No. You pay once, and the pass ends on its last day. If you want more time, you get another one.',
  },
  {
    question: 'What happens to my page when it ends?',
    answer:
      'It stays online and looks the same. The Folix line comes back, and to publish changes in a premium template you need a pass or a free template. Nothing you wrote is lost.',
  },
  {
    question: 'And to my own domain?',
    answer:
      'It works for 14 more days, so there is time to decide. After that it leads to your free address. Your settings are kept for the next pass.',
  },
  {
    question: 'What if I get a second pass early?',
    answer: 'It starts when the first one ends. No day is lost.',
  },
  {
    question: 'Is free going away?',
    answer: 'No. Making, editing and publishing a page is free, and stays free.',
  },
];

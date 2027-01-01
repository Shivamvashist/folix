import { SLUG_HOLD_DAYS } from '@folix/schema';

import { IS_PREMIUM_ON } from '@/config/premium';
import { SITE } from '@/config/site';
import type { LegalDocument } from '@/content/legal';

/** The terms of use. Keep them true: a change to limits, prices or moderation changes this too. */
export const TERMS: LegalDocument = {
  title: 'Terms of use',
  lead: 'The agreement between you and Folix, in words you can read.',
  updated: '2026-12-30',
  sections: [
    {
      id: 'agreement',
      title: 'The agreement',
      short: 'Using Folix means you accept these terms.',
      body: [
        `${SITE.name} is a website for making and publishing a portfolio page. It is built and run by ${SITE.author}. By signing in or publishing a page, you accept these terms. If you do not agree, please do not use it.`,
      ],
    },
    {
      id: 'account',
      title: 'Your account',
      short: 'Keep your email account safe. It is your key.',
      body: [
        'You sign in with your email address, Google or GitHub, so whoever controls that account can open your Folix account. Keep it safe, and tell us if you think someone else got in.',
        'One person can have one account. Give your real contact details, so that we can reach you.',
      ],
    },
    {
      id: 'content',
      title: 'Your content is yours',
      short: 'You own what you write. We only show it.',
      body: [
        'Everything you put in your portfolio stays yours. You give us permission to store it, format it and show it at your address, only so that Folix can work. That permission ends when you delete it.',
        'You are responsible for what you publish. Make sure it is true, that it is yours or that you may use it, and that it does not reveal something you promised an employer or a client to keep private.',
      ],
    },
    {
      id: 'rules',
      title: 'What is not allowed',
      short: 'Be yourself, and do no harm.',
      body: [
        'Do not use Folix to:',
        [
          'Pretend to be another person or company, or claim work that is not yours.',
          'Trick people into giving money, passwords or personal details.',
          'Publish spam, or pages that exist only for advertising or links.',
          'Publish hateful, abusive, sexual or graphic content, or anything illegal.',
          'Break into, overload or copy the service, or get around its limits.',
        ],
      ],
    },
    {
      id: 'takedown',
      title: 'Reports and taking pages down',
      short: 'We can take a page offline, and you can ask us to look again.',
      body: [
        'Every public page has a “Report this page” link. We review reports, and take a page offline when we believe it breaks these terms or the law. We can do this without warning when people could be harmed.',
        'If it happens to your page, the editor tells you why. You keep your draft, and you can write to us if you have fixed it or think we got it wrong.',
        'We can ban accounts that break the rules badly or again and again. A banned person cannot sign in and their pages are offline, but nothing is deleted. The sign-in page says why, and you can write to us about it, also to get a copy of your details.',
        'We can take a template away when something is wrong with it. Your page then wears another one until you choose, and nothing you wrote changes.',
      ],
    },
    {
      id: 'addresses',
      title: 'Your address',
      short: 'First come, first served, within reason.',
      body: [
        `The address of your page is yours to use while your portfolio has it. If you change or delete it, we hold the old one for ${SLUG_HOLD_DAYS} days and then someone else can have it. We may take back an address that uses another person’s or company’s name to mislead people.`,
      ],
    },
    {
      id: 'service',
      title: 'The service',
      short: 'Free to use, and offered as it is.',
      body: [
        IS_PREMIUM_ON
          ? 'Making, editing and publishing a page on Folix is free. Some things need a premium pass. Passes are not on sale yet. When they are, you will see the price before you pay, and a pass will end by itself: nothing will be charged without your agreement.'
          : 'Making, editing and publishing a page on Folix is free. If something is ever added that costs money, you will see the price before you pay, and nothing will be charged without your agreement.',
        'We work to keep Folix running and your pages online, but we cannot promise it will never fail, change or stop. It is offered as it is, without guarantees. Keep your own copy of anything important: you can download your data in Settings at any time.',
      ],
    },
    {
      id: 'liability',
      title: 'If something goes wrong',
      short: 'We are responsible only as far as the law requires.',
      body: [
        'As far as the law allows, we are not responsible for indirect losses, such as a missed job, lost income or lost data, that come from using Folix or not being able to use it. Nothing here takes away rights the law gives you that cannot be given up.',
      ],
    },
    {
      id: 'ending',
      title: 'Leaving',
      short: 'Go whenever you like.',
      body: [
        'You can delete your account in Settings at any time. If we ever close Folix, we will give you fair notice and time to download your data.',
      ],
    },
    {
      id: 'changes',
      title: 'Changes to these terms',
      short: 'We will tell you before a big change.',
      body: [
        'We may update these terms as Folix grows. The date at the top shows the latest version. For a change that affects your rights, we will tell people who have an account before it starts. If you keep using Folix after that, you accept it.',
      ],
    },
  ],
};

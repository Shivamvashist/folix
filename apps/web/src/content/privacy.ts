import { SLUG_HOLD_DAYS } from '@folix/schema';

import { IS_PREMIUM_ON } from '@/config/premium';
import { SITE } from '@/config/site';
import type { LegalDocument } from '@/content/legal';

/**
 * The privacy policy, for a site with or without a model that reads CVs. Every statement describes what the code does today. Update it in the same
 * change as the code when a new detail is stored, a new service is used, or the AI is switched on.
 */
export function getPrivacy({ readsCvWithGemini }: { readsCvWithGemini: boolean }): LegalDocument {
  return {
    title: 'Privacy policy',
    lead: 'What Folix keeps about you, why, and how to take it back.',
    updated: '2027-01-02',
    sections: [
      {
        id: 'who',
        title: 'Who we are',
        short: 'One person runs Folix.',
        body: [
          `${SITE.name} is a website for making a portfolio page. It is built and run by ${SITE.author}, who is responsible for the personal details described here. “We” and “us” below mean ${SITE.name}.`,
        ],
      },
      {
        id: 'account',
        title: 'Your account',
        short: 'Your name, your email and how you sign in.',
        body: [
          'When you sign in we keep:',
          [
            'Your name and email address, and your profile picture if Google or GitHub shares one.',
            'If you sign in with Google or GitHub, the account number and access keys they give us. We use them only to sign you in.',
            'A record of each sign-in: when it started, your network (IP) address and your browser type. It keeps you signed in and helps us spot misuse.',
            'The days on which you used Folix, for up to 13 months, so we can see how many people come back. Not what you did on them.',
          ],
          'We never see or store a password, because Folix does not use them.',
        ],
      },
      {
        id: 'portfolio',
        title: 'What you put in a portfolio',
        short: 'Drafts are private. Publishing makes a page public.',
        body: [
          'We keep the details you type, import or edit, such as your work, projects, skills and links, so we can build and show your portfolio. A draft can be seen only by you.',
          'When you press Publish, that version becomes a public web page. Anyone can visit it, and search engines can list it unless you hide it from them. Your email address is on the page only if you put it there. Copies made by search engines or other people are outside our control.',
          'If you connect a domain of your own, we keep its name. We give it to Vercel, which answers for it, and look up its public settings through Cloudflare to see when it is ready.',
        ],
      },
      {
        id: 'cv',
        title: 'Your CV',
        short: 'We read the file, then forget it.',
        body: [
          'If you upload a CV, we read it to fill in your details and do not store the file. What we found stays in your browser until you build the portfolio. Only the details you go ahead with are saved to your account.',
          ...(readsCvWithGemini
            ? [
                'To read it well, we send the file to Google Gemini, an AI service, which hands back the details in it. That includes everything written in the file, also a phone number or an address, though we do not copy those two into your details. It is used for reading CVs and nothing else: your portfolio and your messages are never sent to an AI service.',
                'For each file read this way we keep how long it took, how much text it was and whether it worked, so we can see what it costs. We do not keep what was in it.',
              ]
            : ['We do not send your CV or your portfolio to any AI service.']),
        ],
      },
      {
        id: 'visitors',
        title: 'People who visit a portfolio',
        short: 'We count visits, not people.',
        body: [
          'For each public page we keep the number of visits per day. We do not record who visited, from where, or what else they looked at.',
          'If a visitor writes to a page’s owner, we keep the name, email address and message they enter, and show them to that owner. We also keep a scrambled code made from their network address, used only to stop floods of messages and removed after about a day. It cannot be turned back into the address.',
          'If a visitor reports a page, we keep the reason and the details they write, and nothing about who sent it.',
          'To stop scripts from flooding the site, we count how often one visitor or account does something in a short time. These counts are kept under a scrambled code and cleared about once a day.',
        ],
      },
      {
        id: 'folix-visits',
        title: 'Visits to Folix itself',
        short: 'Numbers per day, and nothing about you.',
        body: [
          'We count how many visits our own pages get each day, and how many different people made them in a day and in a month, which part of the site they begin on, and what kind of place they come from: a search engine, a social network, a portfolio, another site, or nowhere we know. Your browser works out that one word and sends only that. We never receive the address you came from through it, and we do not keep who you are.',
          'To count people and not only visits, your browser remembers the last day it was counted on. It tells us only whether you are new today, new this month or new altogether. There is no number or code that stands for you.',
          ...(IS_PREMIUM_ON
            ? [
                'When you come across something that needs a premium pass, we note what it was, where, and whether you wanted one. It tells us what is worth building, and whom to write to when passes go on sale. We keep it for 13 months.',
              ]
            : []),
        ],
      },
      {
        id: 'waitlist',
        title: 'The waitlist',
        short: 'Your name, your email and what you chose to tell us.',
        body: [
          'If you join the waitlist we keep your name and email address, and your answers about the price and your feedback if you gave any. A question you skip is kept as not answered.',
          'We use this to tell you when Folix opens and to decide what to build. We do not share it, and it stays until you ask us to remove it. Being on the waitlist does not make an account.',
        ],
      },
      {
        id: 'admins',
        title: 'What our admins can see and do',
        short: 'Enough to keep Folix safe, and every change is written down.',
        body: [
          'Whoever runs Folix can see your name, email address, picture, how you sign in, when you joined and were last here, your pages with their address, visits and reports, and how much AI reading your CVs used. They do not see your messages in it, or your drafts beyond the name on them.',
          'They can take a page down and ban an account. Each time we write down what was done, when, by whom and why. That record names accounts by number, not by name or email, and stays after an account is deleted, so that we can answer for our decisions.',
        ],
      },
      {
        id: 'browser',
        title: 'Cookies and your browser',
        short: 'One cookie, to keep you signed in.',
        body: [
          'We use cookies only to sign you in and keep you signed in. There are no advertising or tracking cookies, so there is no cookie banner.',
          'Your browser itself also remembers your light or dark choice, whether the menu is folded, that you are signed in, half-finished forms, which visits it has already counted, and the last day it was counted on. This stays on your device.',
        ],
      },
      {
        id: 'sharing',
        title: 'Who else handles your details',
        short: 'Only the services that make Folix work. We never sell data.',
        body: [
          'We do not sell your details or show ads. These companies process them for us, only to run the site:',
          [
            'Vercel, which hosts the website and keeps short technical logs that can include network addresses.',
            'Neon, which hosts the database.',
            'Resend, which delivers sign-in emails.',
            'Google or GitHub, if you choose to sign in with them.',
            ...(readsCvWithGemini ? ['Google, whose Gemini service reads a CV you upload.'] : []),
          ],
          'They may handle data in other countries, under their own legal safeguards. We may also share details when the law requires it.',
        ],
      },
      {
        id: 'keeping',
        title: 'How long we keep things',
        short: 'Until you delete them.',
        body: [
          'Your account and portfolios stay until you delete them. You can do that yourself in Settings, and it takes effect at once.',
          `When you delete a portfolio, its visits, messages and reports go with it. When you delete your account, everything in it goes. The only thing left is the web address you used, which we hold for at least ${SLUG_HOLD_DAYS} days with no link to you, so that nobody can take it and pose as you.`,
          'Database backups can hold deleted details for a short time before they are overwritten.',
        ],
      },
      {
        id: 'rights',
        title: 'Your choices and rights',
        short: 'See it, fix it, download it, delete it.',
        body: [
          [
            'See and correct your details in the editor and in Settings.',
            'Download everything as a file in Settings.',
            'Delete a portfolio or your whole account at any time.',
            'Ask us to stop using your details in a certain way, or ask us anything about them.',
          ],
          'We use your details to give you the service you asked for, and to keep it safe and working. If you wrote to someone through their page and want that message removed, tell us. If you think we have handled your details badly, you can also complain to the data protection authority where you live.',
        ],
      },
      {
        id: 'changes',
        title: 'Changes to this policy',
        short: 'The date at the top tells you when it last changed.',
        body: [
          'If we change what we collect or who handles it, we will update this page first. For a big change, we will also tell people who have an account.',
        ],
      },
    ],
  };
}

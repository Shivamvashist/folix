/** Words of the waitlist page. Nothing here may load Zod in a visitor's browser (decision 185). */
export const WAITLIST = {
  hero: {
    title: ['Drop a CV.', 'Get a website.'],
    lead: 'Folix turns your CV into a finished portfolio website in a few minutes. Every word stays yours to change.',
    cta: 'Join the waitlist',
    craft: 'Every template is hand-picked, clean and made to be read.',
    /** Shown struck out, and read out as `craftSpoken`. */
    craftStruck: 'AI slop',
    craftSpoken: 'No AI slop.',
  },
  form: {
    title: ['Save your', 'spot.'],
    lead: 'The doors open soon. Leave your email and hear it first.',
    name: 'Your name',
    email: 'Email',
    optional: 'optional',
    optionalNote: 'only if you feel like it',
    price: 'How much would you pay for it monthly?',
    priceHint: 'In rupees. Skip it if you are not sure.',
    noPrice: 'No answer',
    /** After the amount, for screen readers. */
    perMonth: 'a month',
    clearPrice: 'Clear',
    feedback: 'Suggestions or feedback',
    feedbackPlaceholder: 'An idea, a wish, something you would love to see',
    submit: 'Join the waitlist',
    sending: 'Taking it',
    done: 'You are in',
    promise: 'One email when it opens. No spam, and we never share your address.',
    offline: 'That did not go through. Check your connection and try again.',
  },
  counter: {
    label: 'On the list so far',
    nobody: 'Nobody yet. Be the first.',
    spoken: (count: number) =>
      `${count.toLocaleString('en')} ${count === 1 ? 'person is' : 'people are'} on the waitlist.`,
  },
  ticket: {
    label: 'Folix waitlist',
    stamp: 'On the list',
    title: 'You are on the list.',
    /** Before and after the address. */
    body: ['We will write to', 'as soon as Folix opens.'],
    again: 'Wrong email? Start over',
  },
  footer: { privacy: 'Privacy' },
} as const;

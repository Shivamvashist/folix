import { buttonVariants } from '@/components/ui/button';
import { SITE } from '@/config/site';

/** At an address of its own there is nothing else to go to, so this says only that the page is away. */
export default function NothingAtHost() {
  return (
    <main id="main" className="flex flex-1 flex-col items-center justify-center px-5 py-24 text-center">
      <h1 className="font-display text-title font-semibold">No page here right now.</h1>
      <p className="mt-4 max-w-md text-lead text-muted-foreground">
        Its owner may have taken it offline, or may still be setting it up.
      </p>
      <a href={SITE.url} className={buttonVariants({ variant: 'outline', className: 'mt-8' })}>
        What is {SITE.name}?
      </a>
    </main>
  );
}

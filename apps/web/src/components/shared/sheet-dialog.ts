/** A native `<dialog>` that is a window on wide screens, and comes up from below as a sheet on a phone. */
export const SHEET_DIALOG =
  'm-auto max-h-[calc(100dvh-1rem)] overflow-y-auto overscroll-contain rounded-[2rem] bg-card p-0 text-base text-card-foreground shadow-lift ' +
  'max-sm:mx-0 max-sm:mb-0 max-sm:w-full max-sm:max-w-none max-sm:rounded-b-none ' +
  'translate-y-8 opacity-0 transition-[opacity,translate,display,overlay] transition-discrete duration-300 ease-out-expo open:translate-y-0 open:opacity-100 max-sm:translate-y-full max-sm:open:translate-y-0 ' +
  'starting:open:translate-y-8 starting:open:opacity-0 max-sm:starting:open:translate-y-full ' +
  'backdrop:bg-black/55 backdrop:opacity-0 backdrop:transition-[opacity,display,overlay] backdrop:transition-discrete backdrop:duration-300 open:backdrop:opacity-100 starting:open:backdrop:opacity-0';

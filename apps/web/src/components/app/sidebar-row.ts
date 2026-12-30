/** A row of the sidebar. Folded, only the icon stays, and its name comes out beside it. */
export const SIDEBAR_ROW =
  'group/row relative flex h-11 w-full items-center gap-3 rounded-xl px-2 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 rail:justify-center rail:px-0';

/** The words in a row. Folded, they are the row's name on a small label, shown when it is pointed at. */
export const SIDEBAR_LABEL =
  'min-w-0 flex-1 truncate text-left rail:pointer-events-none rail:absolute rail:left-full rail:ml-3 rail:flex-none rail:rounded-lg rail:bg-foreground rail:px-2.5 rail:py-1.5 rail:text-xs rail:whitespace-nowrap rail:text-background rail:opacity-0 rail:transition-opacity rail:group-hover/row:opacity-100 rail:group-focus-visible/row:opacity-100';

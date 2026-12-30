/**
 * The way from the machine on the landing page into the tour. The CV was dropped there, so the tour
 * goes on inside the machine and does not ask for it again. Kept in memory only: a reload, or a
 * link to the tour, starts at the beginning.
 */
let isCvInside = false;

/** Call just before opening the tour. */
export function enterTourWithCv() {
  isCvInside = true;
}

/** Tells the tour that the CV is in the machine already, once. */
export function takeTourEntry(onInside: () => void) {
  if (!isCvInside) return;
  isCvInside = false;
  onInside();
}

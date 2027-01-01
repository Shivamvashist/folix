import { type RefObject, useEffect, useEffectEvent } from 'react';

/** A finger that rests this long on the paper wants the paper, in milliseconds. */
const REST = 140;
/** Less than this is a trembling finger, in pixels. */
const TREMBLE = 3;

type TouchGripOptions = {
  element: RefObject<HTMLElement | null>;
  isOn: boolean;
  onGrip: () => void;
  onLoose: () => void;
};

/**
 * Lets a finger take the paper on a page that scrolls. A quick swipe up or down is for the page. Resting
 * on the paper first, or pulling it to the side, takes it, and so does pulling it down at the top of the
 * page, where there is nothing to scroll back to.
 */
export function useTouchGrip({ element, isOn, onGrip, onLoose }: TouchGripOptions) {
  const grip = useEffectEvent(onGrip);
  const loosen = useEffectEvent(onLoose);

  useEffect(() => {
    const paper = element.current;
    if (!isOn || !paper) return;
    let owner: 'nobody' | 'paper' | 'page' = 'nobody';
    let from = { x: 0, y: 0 };
    let rest: ReturnType<typeof setTimeout> | undefined;

    function give(next: 'paper' | 'page') {
      clearTimeout(rest);
      owner = next;
      if (next === 'paper') grip();
    }

    function start({ touches }: TouchEvent) {
      const [finger] = touches;
      // Two fingers zoom the page.
      if (!finger || touches.length > 1) {
        if (owner === 'paper') loosen();
        return give('page');
      }
      owner = 'nobody';
      from = { x: finger.clientX, y: finger.clientY };
      clearTimeout(rest);
      rest = setTimeout(() => give('paper'), REST);
    }

    function move(event: TouchEvent) {
      const [finger] = event.touches;
      if (finger && owner === 'nobody') {
        const x = finger.clientX - from.x;
        const y = finger.clientY - from.y;
        if (Math.hypot(x, y) < TREMBLE) return;
        const isSideways = Math.abs(x) > Math.abs(y);
        give(isSideways || (y > 0 && window.scrollY <= 0) ? 'paper' : 'page');
      }
      // Without this the browser takes the finger for scrolling and the paper is lost.
      if (owner === 'paper' && event.cancelable) event.preventDefault();
    }

    function end() {
      clearTimeout(rest);
      if (owner === 'paper') loosen();
      owner = 'nobody';
    }

    paper.addEventListener('touchstart', start, { passive: true });
    // React listens to this one passively, and then it cannot keep the page still.
    paper.addEventListener('touchmove', move, { passive: false });
    paper.addEventListener('touchend', end);
    paper.addEventListener('touchcancel', end);
    return () => {
      clearTimeout(rest);
      paper.removeEventListener('touchstart', start);
      paper.removeEventListener('touchmove', move);
      paper.removeEventListener('touchend', end);
      paper.removeEventListener('touchcancel', end);
    };
  }, [element, isOn]);
}

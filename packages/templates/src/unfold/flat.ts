import { type Papers } from './palette';
import { Pen } from './pen';
import { cutScene } from './scenes';
import type { Spread } from './spreads';

/** The same scene as a flat picture, for a browser that cannot draw in three dimensions. */
export function drawFlat(canvas: HTMLCanvasElement, spread: Spread, papers: Papers, font: string) {
  const context = canvas.getContext('2d');
  if (!context) return;
  const { width, height } = canvas;
  const unit = Math.min(width / 5.8, height / 3.6);
  context.clearRect(0, 0, width, height);
  cutScene(spread.subject).forEach((card, index) => {
    const pen = new Pen({ papers, width: card.width, height: card.height, font });
    card.draw(pen);
    const { colour } = pen.finish(unit);
    context.drawImage(
      colour,
      (width - colour.width) / 2,
      height * 0.74 + index * unit * 0.14 - colour.height,
    );
  });
}

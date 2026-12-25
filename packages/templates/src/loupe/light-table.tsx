'use client';

import {
  createContext,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
  useContext,
  useRef,
  useState,
} from 'react';

import { LAMP_OFF, LAMP_ON } from './style';
import { useReading } from './use-reading';

type Table = {
  /** The frame whose full text is being read, or that the pointer rests on in the text. */
  current: number;
  /** Frames to pick out, such as every project that used a skill. Null for none. */
  lit: readonly number[] | null;
  light: (frames: readonly number[] | null) => void;
  isLampOn: boolean;
  switchLamp: () => void;
};

const TableContext = createContext<Table>({
  current: 0,
  lit: null,
  light: () => undefined,
  isLampOn: true,
  switchLamp: () => undefined,
});

export const useTable = () => useContext(TableContext);

type LightTableProps = {
  children: ReactNode;
  /** Ids of the full texts, in frame order. */
  targets: readonly string[];
  isStill: boolean;
  style?: CSSProperties;
  className?: string;
};

/**
 * The table everything lies on. It keeps the sheet and the text in step: it knows which frame is
 * being read, which ones to pick out, and whether the lamp under the table is on.
 */
export function LightTable({ children, targets, isStill, style, className }: LightTableProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [pointedAt, setPointedAt] = useState<number | null>(null);
  const [lit, setLit] = useState<readonly number[] | null>(null);
  const [isLampOn, setIsLampOn] = useState(true);
  const reading = useReading(rootRef, targets.join(' '), isStill);

  function handlePointerOver(event: PointerEvent) {
    if (event.pointerType !== 'mouse' || !(event.target instanceof Element)) return;
    const block = event.target.closest('[data-frame]');
    const index = block ? targets.indexOf(block.id) : -1;
    setPointedAt(index >= 0 ? index : null);
  }

  return (
    <TableContext
      value={{
        current: pointedAt ?? reading,
        lit,
        light: setLit,
        isLampOn,
        switchLamp: () => setIsLampOn((wasOn) => !wasOn),
      }}
    >
      <div
        ref={rootRef}
        data-table=""
        style={{ ...(isLampOn ? LAMP_ON : LAMP_OFF), ...style } as CSSProperties}
        className={className}
        onPointerOver={isStill ? undefined : handlePointerOver}
      >
        {children}
      </div>
    </TableContext>
  );
}

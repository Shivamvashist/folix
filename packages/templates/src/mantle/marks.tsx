'use client';

import type { ReactNode } from 'react';

import { MessageBox } from '../message/message-box';
import { SignalSend } from '../message/signal-send';
import type { TemplateUi } from '../types';
import { useCourt } from './court';
import { MESSAGE_LOOK } from './style';

/** A result of a project. Pointing at it lights its ray on the seal, and the seal lights it back. */
export function RayPoint({ seal, ray, children }: { seal: number; ray: number; children: ReactNode }) {
  const court = useCourt();
  const isLit = court.ray?.seal === seal && court.ray.ray === ray;
  return (
    <li
      data-lit={isLit || undefined}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') court.lightRay({ seal, ray });
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === 'mouse') court.lightRay(null);
      }}
      onClick={() => court.lightRay({ seal, ray })}
      className="group/ray group relative py-2.5 pl-11 leading-relaxed text-pretty"
    >
      <svg
        viewBox="0 0 28 10"
        aria-hidden="true"
        className="absolute top-[1.2em] left-0 w-7 origin-left fill-[color-mix(in_oklab,var(--ash)_48%,transparent)] transition duration-300 group-data-lit/ray:scale-x-120 group-data-lit/ray:fill-(--light) group-data-lit/ray:drop-shadow-[0_0_6px_var(--light)] motion-reduce:transition-none"
      >
        <path d="M0 5 10 0.5 28 5 10 9.5Z" />
      </svg>
      {children}
    </li>
  );
}

/** One role. Its rivet lights up as the piece of the armour it stands for locks on. */
export function RoleItem({
  id,
  index,
  className,
  children,
}: {
  id: string;
  index: number;
  className: string;
  children: ReactNode;
}) {
  const { worn } = useCourt();
  return (
    <li
      id={id}
      data-role=""
      data-on={worn > index || undefined}
      className={`group group/role relative pl-9 ${className}`}
    >
      <span
        aria-hidden="true"
        className="absolute top-3 bottom-[-2.6rem] left-[0.42rem] w-px bg-[color-mix(in_oklab,var(--gilt)_35%,transparent)] group-last/role:bottom-0"
      />
      <span
        aria-hidden="true"
        className="absolute top-2 left-0 size-3.5 rotate-45 border border-(--gilt) bg-(--night) transition duration-700 group-data-on/role:rotate-225 group-data-on/role:bg-(--gilt) group-data-on/role:shadow-[0_0_16px_0_var(--gilt)] motion-reduce:transition-none"
      />
      {children}
    </li>
  );
}

/** A group of skills. Its ring turns to the front while somebody points at it. */
export function RingGroup({ index, children }: { index: number; children: ReactNode }) {
  const { ring, chooseRing } = useCourt();
  return (
    <div
      data-lit={ring === index || undefined}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') chooseRing(index);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === 'mouse') chooseRing(-1);
      }}
      onClick={() => chooseRing(index)}
      className="group/ring group relative border-t border-[color-mix(in_oklab,var(--gilt)_32%,transparent)] py-6 before:absolute before:-top-px before:left-0 before:h-px before:w-full before:origin-left before:scale-x-0 before:bg-(--light) before:shadow-[0_0_10px_var(--light)] before:transition-transform before:duration-700 before:ease-out data-lit:before:scale-x-100 motion-reduce:before:transition-none"
    >
      {children}
    </div>
  );
}

/** A message to the owner. The figure reads along, and nods when it has arrived. */
export function Audience({ ui, name }: { ui: TemplateUi; name: string }) {
  const { receive } = useCourt();
  return (
    <MessageBox
      ui={ui}
      name={name}
      Send={SignalSend}
      look={MESSAGE_LOOK}
      label="Request an audience"
      className="mt-10"
      onSent={receive}
    />
  );
}

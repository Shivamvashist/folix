'use client';

import { FileText, FileUp } from 'lucide-react';
import { useRef, useState } from 'react';

import { MachineScene, type MachineSceneHandle } from '@/components/machine/machine-scene';
import { MACHINE_REFUSES, MACHINE_WORDS } from '@/content/machine';
import { useFileDrop } from '@/hooks/use-file-drop';
import { REDUCED_MOTION, useMediaQuery } from '@/hooks/use-media-query';
import { CV_ACCEPT, getCvFileProblem } from '@/lib/cv-file';
import { cn } from '@/lib/utils';

const REFUSING = { ...MACHINE_WORDS, says: { ...MACHINE_WORDS.says, waiting: MACHINE_REFUSES } };

type CvMachineProps = {
  /** What is wrong with the last file, shown by the page in the element with this id. */
  problemId?: string;
  onProblem: (problem: string | null) => void;
  /** Called when the file is inside, and the screen is dark. */
  onEntered: (file: File) => void;
  isOnRail?: boolean;
  /** Sets the size: see `MachineScene`. */
  className: string;
};

/**
 * The machine, waiting for a real CV. An empty sheet hangs over it. A file that is dropped anywhere on
 * the page, or picked with the key, is written on the sheet and falls in.
 */
export function CvMachine({ problemId, onProblem, onEntered, isOnRail, className }: CvMachineProps) {
  const isStill = useMediaQuery(REDUCED_MOTION);
  const scene = useRef<MachineSceneHandle>(null);
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const isOver = useFileDrop({ onFile: take, isOff: file !== null });

  function take(next: File) {
    if (file) return;
    const problem = getCvFileProblem(next);
    onProblem(problem);
    if (problem) return;
    if (isStill) return onEntered(next);
    setFile(next);
    scene.current?.feed();
  }

  return (
    <>
      <MachineScene
        ref={scene}
        words={problemId ? REFUSING : MACHINE_WORDS}
        keyLabel={
          <>
            Choose your CV
            <FileUp aria-hidden="true" className="group-hover/key:-translate-y-0.5" />
          </>
        }
        keyDescribedBy={problemId}
        isEager={isOver}
        isOnRail={isOnRail}
        isStill={isStill}
        onPress={() => {
          if (!file) input.current?.click();
        }}
        onEntered={() => {
          if (file) onEntered(file);
        }}
        paperClassName={file ? undefined : 'border-2 border-dashed border-foreground/35 p-0'}
        className={className}
      >
        {file ? (
          <NamedSheet name={file.name} />
        ) : (
          <EmptySheet isOver={isOver} onPick={() => input.current?.click()} />
        )}
      </MachineScene>
      <input
        ref={input}
        type="file"
        accept={CV_ACCEPT}
        aria-hidden="true"
        tabIndex={-1}
        data-testid="cv-file"
        className="hidden"
        onChange={(event) => {
          const next = event.target.files?.[0];
          // Reset, so choosing the same file again still counts as a change.
          event.target.value = '';
          if (next) take(next);
        }}
      />
      <p role="status" className="sr-only">
        {file ? `${file.name} is going into the machine.` : ''}
      </p>
    </>
  );
}

/** For the mouse only: the key on the machine does the same, and is what the keyboard uses. */
function EmptySheet({ isOver, onPick }: { isOver: boolean; onPick: () => void }) {
  return (
    <div
      onClick={onPick}
      className={cn(
        'flex size-full cursor-pointer flex-col items-center justify-center gap-[0.8em] text-center transition-colors',
        isOver && 'bg-brand/40',
      )}
    >
      <FileUp className="size-[2.2em]" />
      <p className="font-display text-[max(1.05em,12px)] leading-tight font-semibold tracking-tight">
        {isOver ? 'Drop it!' : 'Your CV'}
        <span className="mt-[0.4em] block font-sans text-[0.75em] font-normal tracking-normal text-muted-foreground">
          {isOver ? 'let go' : 'drop it here'}
        </span>
      </p>
    </div>
  );
}

/** What is in the file is never shown: only its name, over grey lines. */
function NamedSheet({ name }: { name: string }) {
  return (
    <>
      <p className="flex items-center gap-[0.4em] font-mono text-[0.62em]">
        <FileText className="size-[1.4em] shrink-0" />
        <span className="truncate">{name}</span>
      </p>
      <span className="mt-[1.1em] block h-[0.8em] w-1/2 rounded-full bg-foreground" />
      {['w-full', 'w-11/12', 'w-3/4', 'w-full', 'w-5/6', 'w-full', 'w-2/3'].map((width, index) => (
        <span
          key={index}
          className={cn('mt-[0.6em] block h-[0.35em] rounded-full bg-foreground/20', width)}
        />
      ))}
    </>
  );
}

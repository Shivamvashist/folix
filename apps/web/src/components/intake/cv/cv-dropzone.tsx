'use client';

import { FileUp, ShieldCheck } from 'lucide-react';
import { motion } from 'motion/react';
import { type DragEvent, useId, useRef, useState } from 'react';

import { cn } from '@/lib/utils';

type CvDropzoneProps = {
  onFile: (file: File) => void;
  error: string | null;
};

export const CV_ACCEPT =
  '.pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const MAX_MB = 4;

/** Quick checks in the browser, so an obviously wrong file never uploads. The server checks again. */
export function getCvFileProblem(file: File): string | null {
  if (!/\.(pdf|docx)$/i.test(file.name)) return 'Upload a PDF or a Word (.docx) file.';
  if (file.size === 0) return 'That file is empty.';
  if (file.size > MAX_MB * 1024 * 1024) return `That file is over ${MAX_MB} MB. Try a smaller export.`;
  return null;
}

export function CvDropzone({ onFile, error }: CvDropzoneProps) {
  const inputId = useId();
  const errorId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files[0];
    if (file) onFile(file);
  }

  return (
    <div>
      <motion.label
        htmlFor={inputId}
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        animate={{ scale: isDragging ? 1.015 : 1 }}
        transition={{ type: 'spring', stiffness: 300, damping: 22 }}
        className={cn(
          'group relative flex min-h-80 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-[2rem] border-2 border-dashed px-6 py-14 text-center transition-colors focus-within:ring-3 focus-within:ring-ring/50',
          isDragging ? 'border-foreground bg-brand-soft' : 'border-input bg-card hover:border-foreground/40',
        )}
      >
        <motion.span
          className="flex size-16 items-center justify-center rounded-2xl bg-brand text-brand-foreground shadow-soft"
          animate={isDragging ? { y: -6, rotate: -6 } : { y: 0, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 14 }}
        >
          <FileUp aria-hidden="true" className="size-7" />
        </motion.span>
        <span className="mt-6 font-display text-2xl font-semibold tracking-tight">
          {isDragging ? 'Drop it here' : 'Drop your CV here'}
        </span>
        <span className="mt-2 text-muted-foreground">
          or <span className="font-medium text-foreground underline underline-offset-4">choose a file</span>.
          PDF or Word, up to {MAX_MB} MB.
        </span>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept={CV_ACCEPT}
          aria-describedby={error ? errorId : undefined}
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0];
            // Reset so choosing the same file again still fires a change.
            event.target.value = '';
            if (file) onFile(file);
          }}
        />
      </motion.label>

      {error ? (
        <p id={errorId} role="alert" className="mt-4 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      <p className="mt-5 flex items-start gap-2 text-sm text-muted-foreground">
        <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        Your file is read once to pick out your details, then thrown away. Phone numbers and home addresses
        are never copied.
      </p>
    </div>
  );
}

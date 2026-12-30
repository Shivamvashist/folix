'use client';

import type { IntakeAnswers } from '@folix/schema';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { motion } from 'motion/react';
import type { ComponentProps } from 'react';

import { CvFound } from '@/components/intake/cv/cv-found';
import { CvScanner } from '@/components/intake/cv/cv-scanner';
import { StepTitle } from '@/components/intake/step-screen';
import { ScanBay } from '@/components/machine/scan-bay';
import { KeyButton } from '@/components/shared/key-button';
import { Button } from '@/components/ui/button';

type CvScanScreenProps = {
  fileName: string;
  isScanning: boolean;
  /** Null until the file has been read. */
  answers: IntakeAnswers | null;
  found: ComponentProps<typeof CvFound>['found'];
  /** How many things the CV did not say. */
  questionCount: number;
  onContinue: () => void;
  onStartOver: () => void;
};

/** The file being read, and then what was in it. */
export function CvScanScreen({
  fileName,
  isScanning,
  answers,
  found,
  questionCount,
  onContinue,
  onStartOver,
}: CvScanScreenProps) {
  return (
    <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-16">
      <div className="mx-auto w-full max-w-64 lg:max-w-none">
        <ScanBay>
          <CvScanner fileName={fileName} isScanning={isScanning} isPaper />
        </ScanBay>
      </div>
      <div>
        <p className="eyebrow">{isScanning ? 'Scanning' : 'Here is what we found'}</p>
        <StepTitle key={isScanning ? 'scanning' : 'found'}>
          {isScanning ? 'Reading every line...' : 'Your details, pulled out.'}
        </StepTitle>
        {!isScanning && answers ? (
          <>
            <div className="mt-8">
              <CvFound found={found} answers={answers} />
            </div>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 + found.length * 0.13 }}
              className="mt-8 flex flex-wrap items-center gap-3"
            >
              <KeyButton tone="brand" onClick={onContinue}>
                {questionCount > 0
                  ? `Answer ${questionCount} quick ${questionCount === 1 ? 'question' : 'questions'}`
                  : 'Check the details'}
                <ArrowRight aria-hidden="true" className="group-hover/key:translate-x-1" />
              </KeyButton>
              <Button variant="ghost" onClick={onStartOver}>
                <RotateCcw aria-hidden="true" />
                Use a different file
              </Button>
            </motion.div>
          </>
        ) : null}
      </div>
    </div>
  );
}

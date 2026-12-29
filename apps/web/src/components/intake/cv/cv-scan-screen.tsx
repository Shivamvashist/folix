'use client';

import type { IntakeAnswers } from '@folix/schema';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { motion } from 'motion/react';
import type { ComponentProps } from 'react';

import { CvFound } from '@/components/intake/cv/cv-found';
import { CvScanner } from '@/components/intake/cv/cv-scanner';
import { StepTitle } from '@/components/intake/step-screen';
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
    <div className="grid items-center gap-12 lg:grid-cols-[18rem_1fr] lg:gap-16">
      <CvScanner fileName={fileName} isScanning={isScanning} />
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
              <Button size="lg" onClick={onContinue}>
                {questionCount > 0
                  ? `Answer ${questionCount} quick ${questionCount === 1 ? 'question' : 'questions'}`
                  : 'Check the details'}
                <ArrowRight aria-hidden="true" />
              </Button>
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

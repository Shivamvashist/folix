'use client';

import { useEffect } from 'react';

import { forgetSignedIn } from '@/lib/before-paint';

/** Nobody is signed in: the landing page offers to sign in again, and not the dashboard. Shows nothing. */
export function ForgetSignedIn() {
  useEffect(forgetSignedIn, []);
  return null;
}

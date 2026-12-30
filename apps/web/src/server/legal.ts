import 'server-only';

import { getPrivacy } from '@/content/privacy';
import { env } from '@/env';

/** Whether uploaded CVs go to Google Gemini. Said wherever a CV is asked for. */
export const READS_CV_WITH_GEMINI = env.GEMINI_API_KEY !== undefined;

/** The privacy policy of this site, true to the services that are switched on. */
export const PRIVACY = getPrivacy({ readsCvWithGemini: READS_CV_WITH_GEMINI });

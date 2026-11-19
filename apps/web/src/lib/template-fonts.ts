import { Fraunces, JetBrains_Mono } from 'next/font/google';

/**
 * Fonts used only by portfolio templates. They are declared here, not in the root layout,
 * so marketing and app pages never download them. Put `TEMPLATE_FONT_CLASS` on the element
 * that wraps a rendered template.
 */
const fraunces = Fraunces({ variable: '--font-fraunces', subsets: ['latin'] });
const jetbrainsMono = JetBrains_Mono({ variable: '--font-jetbrains', subsets: ['latin'] });

export const TEMPLATE_FONT_CLASS = `${fraunces.variable} ${jetbrainsMono.variable}`;

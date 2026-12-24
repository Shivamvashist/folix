/** The shape of a legal page. The words are in privacy.ts and terms.ts. */
export type LegalSection = {
  /** Also the link to this section, so keep it when the title changes. */
  id: string;
  title: string;
  /** The section in one plain sentence, shown beside it. */
  short: string;
  /** Paragraphs, and lists of points. */
  body: readonly (string | readonly string[])[];
};

export type LegalDocument = {
  title: string;
  lead: string;
  /** `YYYY-MM-DD`. Change it whenever the meaning changes, not for spelling. */
  updated: string;
  sections: readonly LegalSection[];
};

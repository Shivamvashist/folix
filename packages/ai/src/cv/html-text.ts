const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' };

/**
 * The text of the simple HTML that the Word reader makes, with what the layout said kept: bullets,
 * cells of a table that stand apart, and the address behind a link. It is read, never shown as HTML.
 */
export function htmlToText(html: string): { text: string; links: string[] } {
  const links = [...html.matchAll(/<a [^>]*href="(https?:[^"]+)"/gi)].map((match) => decode(match[1] ?? ''));
  const text = html
    .replace(/<li>/gi, '\n• ')
    // A cell closes its last paragraph itself, so the next cell stays on the same line.
    .replace(/<\/p>\s*(?=<\/t[dh]>)/gi, '')
    .replace(/<\/t[dh]>\s*<t[dh][^>]*>/gi, ' | ')
    .replace(/<br\s*\/?>|<\/(?:p|h[1-6]|li|tr|table)>/gi, '\n')
    .replace(/<[^>]+>/g, '');
  const lines = decode(text)
    .split('\n')
    // A cell that holds paragraphs of its own leaves its separator at the edge.
    .map((line) => line.replace(/^\s*\|\s*|\s*\|\s*$/g, '').trim())
    .filter((line) => line !== '' && line !== '•');
  return { text: lines.join('\n'), links: [...new Set(links)] };
}

function decode(text: string): string {
  return text.replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_whole, name: string) => ENTITIES[name] ?? '');
}

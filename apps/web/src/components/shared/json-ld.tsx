type JsonLdProps = {
  /** A schema.org object. Build it from trusted values and plain data only. */
  data: Record<string, unknown>;
};

/**
 * Structured data for search engines. The JSON is escaped so that content containing
 * `</script>` can never close the tag (docs/rules/06-security-privacy.md, "Output and rendering").
 */
export function JsonLd({ data }: JsonLdProps) {
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}

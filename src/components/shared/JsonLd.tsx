// Structured data for search engines (schema.org JSON-LD). "<" is escaped so
// text from the database (product names, descriptions) can't close the
// <script> tag early.
export default function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}

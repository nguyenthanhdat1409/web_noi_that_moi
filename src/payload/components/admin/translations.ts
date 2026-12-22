type Row = { path: string; id: string };
export type MissingTranslation = { path: string; value: unknown; rows: Row[] };

function record(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function hasContent(value: unknown): boolean {
  if (typeof value === 'string') return Boolean(value.trim());
  if (!record(value)) return value != null;
  if (record(value.root)) return hasContent(value.root);
  if (value.type === 'text') return hasContent(value.text);
  if (value.type === 'linebreak') return false;
  if (Array.isArray(value.children)) return value.children.some(hasContent);
  return true;
}

// Payload returns localized leaves as {vi, en} with locale=all. Stop at the
// leaf so Lexical nodes and their metadata are never treated as form paths.
export function missingTranslations(doc: unknown): MissingTranslation[] {
  const missing: MissingTranslation[] = [];
  function visit(value: unknown, path: string, rows: Row[]) {
    if (Array.isArray(value)) {
      value.forEach((item, index) => {
        if (!record(item) || item.id == null) return;
        const rowPath = `${path}.${index}`;
        visit(item, rowPath, [...rows, { path: rowPath, id: String(item.id) }]);
      });
    } else if (record(value)) {
      if ('vi' in value || 'en' in value) {
        const source = value.vi;
        if (path && (typeof source === 'string' || (record(source) && record(source.root))) && hasContent(source) && !hasContent(value.en)) {
          missing.push({ path, value: source, rows });
        }
        return;
      }
      for (const [key, child] of Object.entries(value)) {
        if (/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(key)) visit(child, path ? `${path}.${key}` : key, rows);
      }
    }
  }
  visit(doc, '', []);
  return missing;
}

type Fields = Record<string, { value?: unknown; disableFormData?: boolean } | undefined>;
export function availableTranslations(missing: MissingTranslation[], fields: Fields) {
  return missing.filter(({ path, rows }) => {
    const field = fields[path];
    return field && !field.disableFormData && !hasContent(field.value)
      && rows.every((row) => String(fields[`${row.path}.id`]?.value) === row.id);
  });
}

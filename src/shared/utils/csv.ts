/**
 * Formula-injection-safe CSV cell encoder (RFC 4180 + spreadsheet DDE mitigation).
 */
export function sanitizeCsvCell(value: string | number | null | undefined): string {
  if (typeof value === 'number') return String(value);
  const str = String(value ?? '');
  const safe = /^[\s]*[=+@-]|^[\t\r\n]/.test(str) ? `'${str}` : str;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function buildCsvDocument(
  header: readonly string[],
  rows: ReadonlyArray<ReadonlyArray<string | number | null | undefined>>
): string {
  return (
    '\ufeff' +
    [header, ...rows].map((row) => row.map(sanitizeCsvCell).join(',')).join('\r\n')
  );
}

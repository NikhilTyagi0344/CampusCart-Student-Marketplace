/**
 * Converts an array of plain objects into RFC 4180 compliant CSV text
 * with formula-injection neutralization for safe spreadsheet opening.
 */
export function toCsv(rows, columns) {
  const escapeCell = (val) => {
    let str = val === null || val === undefined ? '' : String(val);
    // Prefix dangerous spreadsheet formula starters with a single quote
    if (/^[=+\-@\t\r]/.test(str)) {
      str = `'${str}`;
    }
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const header = columns.map((col) => escapeCell(col.label)).join(',');
  const lines = rows.map((row) =>
    columns.map((col) => escapeCell(typeof col.value === 'function' ? col.value(row) : row[col.key])).join(',')
  );

  return [header, ...lines].join('\r\n');
}

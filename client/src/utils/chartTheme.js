/**
 * Shared Recharts Tooltip styling respecting CampusCart's Light & Dark themes.
 */
export function getChartTooltipStyle(theme = 'light') {
  const isDark = theme === 'dark';
  return {
    backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
    borderColor: isDark ? '#334155' : '#E5E7EB',
    borderRadius: '12px',
    color: isDark ? '#F8FAFC' : '#111827',
    fontSize: '12px',
    boxShadow: '0 8px 20px -4px rgba(17, 24, 39, 0.12)',
  };
}

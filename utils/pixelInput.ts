export function parseAndClampPixelValue(
  raw: string,
  min: number,
  max: number,
  defaultValue: number
): number {
  const trimmed = raw.trim();
  if (!trimmed) return defaultValue;
  const parsed = parseInt(trimmed, 10);
  if (isNaN(parsed)) return defaultValue;
  return Math.max(min, Math.min(max, parsed));
}

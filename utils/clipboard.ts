export async function writeTextToClipboard(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    return false;
  } catch (err) {
    console.error('Failed to copy to clipboard:', err);
    return false;
  }
}

export async function readTextFromClipboard(): Promise<string> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.readText) {
      return await navigator.clipboard.readText();
    }
    return '';
  } catch (err) {
    console.error('Failed to read from clipboard:', err);
    return '';
  }
}

export function resolveCopyTitle(
  copied: boolean,
  title?: string,
  copiedTitle?: string
): string {
  if (copied) {
    return copiedTitle || 'Skopiowano!';
  }
  return title || 'Kopiuj';
}

export function resolveCopyLabel(
  copied: boolean,
  label?: string,
  copiedLabel?: string
): string | undefined {
  if (copied) {
    return copiedLabel !== undefined ? copiedLabel : label;
  }
  return label;
}

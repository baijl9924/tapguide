export type ShareOutcome = 'shared' | 'copied' | 'failed';

/** Copy text with the async Clipboard API, falling back to execCommand for WeChat X5 / http. */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to legacy path
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

/**
 * Prefer the system share sheet on phones (lets the elder pick WeChat directly);
 * otherwise copy to clipboard so they can long-press → 粘贴 in the chat with their child.
 * A user cancelling the share sheet is treated as "nothing happened", not as failure.
 */
export async function shareOrCopyText(text: string, title?: string): Promise<ShareOutcome | 'cancelled'> {
  const nav = navigator as Navigator & { share?: (data: ShareData) => Promise<void> };
  const isTouch = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
  if (typeof nav.share === 'function' && isTouch) {
    try {
      await nav.share({ text, title });
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return 'cancelled';
      // otherwise fall back to copy
    }
  }
  return (await copyTextToClipboard(text)) ? 'copied' : 'failed';
}

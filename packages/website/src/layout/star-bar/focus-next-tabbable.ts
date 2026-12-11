const TABBABLE_SELECTOR =
  'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

export function focusNextTabbable(after: Element) {
  for (const candidate of document.querySelectorAll<HTMLElement>(TABBABLE_SELECTOR)) {
    if (after.compareDocumentPosition(candidate) !== Node.DOCUMENT_POSITION_FOLLOWING) continue;
    candidate.focus();
    if (document.activeElement === candidate) return;
  }
}

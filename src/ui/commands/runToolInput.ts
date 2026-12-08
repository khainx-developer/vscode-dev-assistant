export function resolveToolInput(
  needsInput: boolean,
  selectionEmpty: boolean,
  selectionText: string,
  documentText: string,
): string {
  if (!needsInput) {
    return '';
  }
  return selectionEmpty ? documentText : selectionText;
}

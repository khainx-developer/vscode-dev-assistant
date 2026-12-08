export function htmlToText(value: unknown): string {
  const parsed = new DOMParser().parseFromString(String(value ?? ''), 'text/html');
  const blockTags = new Set(['ADDRESS', 'ARTICLE', 'BLOCKQUOTE', 'DIV', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'LI', 'OL', 'P', 'PRE', 'UL']);
  const read = (node: ChildNode): string => {
    if (node.nodeType === Node.TEXT_NODE) return node.nodeValue || '';
    if (node.nodeType !== Node.ELEMENT_NODE) return '';
    const element = node as Element;
    if (element.tagName === 'SCRIPT' || element.tagName === 'STYLE') return '';
    if (element.tagName === 'BR') return '\n';
    const content = Array.from(element.childNodes, read).join('');
    return blockTags.has(element.tagName) ? `\n${content}\n` : content;
  };
  return Array.from(parsed.body.childNodes, read).join('')
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]*\n[ \t]*/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
import { renderMarkdown } from '../shared/markdown';

export interface MarkdownProps {
  source: string;
}

export function Markdown({ source }: MarkdownProps) {
  return <div class="markdown" dangerouslySetInnerHTML={{ __html: renderMarkdown(source) }} />;
}
import * as assert from 'assert';
import { renderMarkdown } from './markdown';

suite('webview markdown', () => {
  test('escapes script img and raw tags before formatting', () => {
    const html = renderMarkdown('<script>alert(1)</script>');
    assert.ok(!html.includes('<script'));
    const payload = renderMarkdown('"><img src=x onerror=1>');
    assert.ok(!payload.includes('<img'));
    const mixed = renderMarkdown('**<b>x</b>**');
    assert.ok(!mixed.includes('<b>'));
    assert.ok(mixed.includes('<strong>'));
  });

  test('renders structural markdown', () => {
    const source = [
      '# Title',
      '',
      'Paragraph with **bold** and *italic* and `code`.',
      '',
      '- one',
      '- two',
      '',
      '1. first',
      '2. second',
      '',
      '---',
    ].join('\n');
    const html = renderMarkdown(source);
    assert.ok(html.includes('<h2>Title</h2>'));
    assert.ok(html.includes('<strong>bold</strong>'));
    assert.ok(html.includes('<em>italic</em>'));
    assert.ok(html.includes('<code>code</code>'));
    assert.ok(html.includes('<ul>'));
    assert.ok(html.includes('<ol>'));
    assert.ok(html.includes('<hr/>'));
  });
});
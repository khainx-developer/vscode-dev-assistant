import * as assert from 'assert';
import { icon, ICON_PATHS } from './icons';

suite('webview icons', () => {
  test('known name includes path inside svg viewBox', () => {
    const html = icon('copy');
    assert.ok(html.includes('<svg viewBox="0 0 24 24">'));
    assert.ok(html.includes(ICON_PATHS.copy));
  });

  test('unknown name uses circle path', () => {
    const html = icon('not-a-real-icon');
    assert.ok(html.includes(ICON_PATHS.circle));
  });

  test("size sm adds icon sm class", () => {
    const html = icon('copy', 'sm');
    assert.ok(html.includes('class="icon sm"'));
  });
});
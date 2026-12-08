import * as assert from 'assert';
import { ICON_PATHS, iconPath } from './icons';

suite('webview icons', () => {
  test('known name returns its svg path', () => {
    assert.strictEqual(iconPath('copy'), ICON_PATHS.copy);
  });

  test('unknown name uses circle path', () => {
    assert.strictEqual(iconPath('not-a-real-icon'), ICON_PATHS.circle);
  });
});
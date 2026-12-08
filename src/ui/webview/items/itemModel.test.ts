import * as assert from 'assert';
import {
  approvalChipLabel,
  approvedReviewers,
  dueReason,
  itemTitleText,
  prStatusChipModels,
  reasonInfo,
  snoozeKeyOf,
} from './itemModel';

suite('itemModel', () => {
  test('approvalChipLabel formats approver counts', () => {
    assert.strictEqual(approvalChipLabel([]), '');
    assert.strictEqual(approvalChipLabel(['alice']), 'alice approved');
    assert.strictEqual(approvalChipLabel(['alice', 'bob']), 'alice, bob approved');
    assert.strictEqual(approvalChipLabel(['alice', 'bob', 'carol']), 'alice, bob +1 approved');
  });

  test('latest review per author wins for approvedReviewers', () => {
    const approvers = approvedReviewers({
      reviews: [
        { author: 'alice', state: 'APPROVED', submittedAt: '2026-01-01T00:00:00.000Z' },
        { author: 'alice', state: 'CHANGES_REQUESTED', submittedAt: '2026-01-02T00:00:00.000Z' },
      ],
    } as never);
    assert.deepStrictEqual(approvers, []);
  });

  test('skips CI chip when checks failing reason is present', () => {
    const chips = prStatusChipModels({ checkStatus: 'FAILURE', reviews: [] } as never, ['pr-checks-failing']);
    assert.ok(!chips.some((chip) => chip.label === 'Checks failing'));
  });

  test('reasonInfo humanises unknown reasons', () => {
    const info = reasonInfo('custom-reason-code');
    assert.strictEqual(info.label, 'custom reason code');
    assert.strictEqual(info.tone, 'neutral');
  });

  test('dueReason classifies due dates', () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const iso = (offsetDays: number) => {
      const date = new Date(today);
      date.setDate(date.getDate() + offsetDays);
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };
    assert.strictEqual(dueReason(iso(-1)), 'jira-overdue');
    assert.strictEqual(dueReason(iso(0)), 'jira-due-today');
    assert.strictEqual(dueReason(iso(1)), 'jira-due-tomorrow');
    assert.strictEqual(dueReason(iso(5)), null);
  });

  test('snoozeKeyOf and itemTitleText', () => {
    assert.strictEqual(snoozeKeyOf({ key: 'a|b' }), 'a');
    assert.strictEqual(itemTitleText({ key: 'x', jiraTask: { key: 'WEB-1', summary: 'Fix' } } as never), 'WEB-1 Fix');
    assert.strictEqual(itemTitleText({ key: 'x', pr: { number: 5, title: 'Hello' } } as never), '#5 Hello');
    assert.strictEqual(itemTitleText({ key: 'x' } as never), 'Attention item');
  });
});
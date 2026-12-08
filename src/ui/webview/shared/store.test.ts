import * as assert from 'assert';
import { createStore } from './store';

suite('webview store', () => {
  test('dispatch runs reducer and notifies subscribers once', () => {
    let calls = 0;
    const store = createStore((state: number, action: { add: number }) => state + action.add, 0);
    store.subscribe(() => {
      calls += 1;
    });
    store.dispatch({ add: 2 });
    assert.strictEqual(store.get(), 2);
    assert.strictEqual(calls, 1);
  });

  test('unsubscribed listener is not called', () => {
    let calls = 0;
    const store = createStore((state: number) => state, 0);
    const unsubscribe = store.subscribe(() => {
      calls += 1;
    });
    unsubscribe();
    store.dispatch(undefined as never);
    assert.strictEqual(calls, 0);
  });

  test('get returns current state', () => {
    const store = createStore((state: { count: number }) => ({ count: state.count + 1 }), { count: 1 });
    assert.deepStrictEqual(store.get(), { count: 1 });
    store.dispatch({ inc: true });
    assert.deepStrictEqual(store.get(), { count: 2 });
  });

  test('same reference does not notify', () => {
    let calls = 0;
    const store = createStore((state: { value: number }) => state, { value: 0 });
    store.subscribe(() => {
      calls += 1;
    });
    store.dispatch(undefined as never);
    assert.strictEqual(calls, 0);
  });
});
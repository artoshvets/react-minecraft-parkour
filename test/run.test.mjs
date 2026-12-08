import test from 'node:test';
import assert from 'node:assert/strict';
import { initial, transition } from '../src/run.mjs';

test('старт, порядок точек, возврат, непрерывный таймер и повтор', () => {
  let state = initial;
  const send = (action) => (state = transition(state, action));
  const step = (mark, now) => send({ type: 'sample', mark, now });

  send({ type: 'enter' });
  send({ type: 'arrived' });
  step('finish', 500);
  assert.equal(state.phase, 'ready');

  step('start', 1000);
  step('cp2', 1200);
  step('finish', 1500);
  assert.equal(state.checkpoint, 0);
  assert.equal(state.phase, 'running');

  step('cp1', 1700);
  send({ type: 'sample', fallen: true, now: 2000 });
  assert.equal(state.destination, 'cp1');
  send({ type: 'arrived' });

  step('start', 2500);
  step('cp2', 3500);
  step('finish', 4750);
  assert.equal(state.phase, 'finished');
  assert.equal(state.elapsed, 3750);

  step('finish', 5000);
  assert.equal(state.elapsed, 3750);

  send({ type: 'enter' });
  assert.equal(state.elapsed, 0);
  assert.equal(state.checkpoint, 0);
});

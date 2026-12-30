// Gamepads without the standard layout: learning one, reading it as a standard one, refusing broken layouts.
const vm = require('node:vm'),
  assert = require('node:assert/strict');
const ctx = vm.createContext({});
vm.runInContext(require('./bundle.cjs').bundle('src/padmap.ts'), ctx);
const M = vm.runInContext('__ev("({PAD_ACTIONS,startLearning,learn,layoutOf,standardView,validLayout})")', ctx);
const same = (a, b) => assert.deepEqual(JSON.parse(JSON.stringify(a)), b);
// A gamepad as Firefox reports an unknown one: seven axes that all read 0 until first used, sixteen buttons.
const pad = (axes = {}, press = []) => ({
  index: 0,
  id: 'test pad',
  axes: Array.from({ length: 7 }, (_, n) => axes[n] ?? 0),
  buttons: Array.from({ length: 16 }, (_, n) => ({ pressed: press.includes(n) })),
});
let now = 0;
// Holds one state of the gamepad for a while, frame by frame; returns what the learner said last.
const hold = (l, p, ms = 400) => {
  let said = 'waiting';
  for (const end = now + ms; now < end; now += 16) {
    const r = M.learn(l, p, now);
    if (r !== 'waiting') said = r;
  }
  return said;
};
const held = (view) => [12, 13, 14, 15, 0, 2, 1, 9].filter((n) => view.buttons[n].pressed);

// The direction pad arrives as one axis with a value per direction; at rest it sits outside the usual range,
// but only after its first use. Buttons for the rest.
const HAT = { up: -1, right: -0.43, down: 0.14, left: 0.71, rest: 3.29 };
{
  const l = M.startLearning(pad());
  let rest = 0;
  for (const d of ['up', 'down', 'left', 'right']) {
    assert.equal(hold(l, pad({ 0: HAT[d] })), 'waiting', d + ' is kept only after the release');
    assert.equal(hold(l, pad({ 0: HAT.rest })), 'taken');
    rest = HAT.rest;
  }
  // A button that was learned is refused for a second action, and the step is asked again.
  assert.equal(hold(l, pad({ 0: rest }, [0])), 'waiting');
  assert.equal(hold(l, pad({ 0: rest })), 'taken');
  assert.equal(hold(l, pad({ 0: rest }, [0])), 'waiting');
  assert.equal(hold(l, pad({ 0: rest })), 'refused');
  assert.equal(l.step, 5);
  // So is a direction of the pad.
  hold(l, pad({ 0: HAT.left }));
  assert.equal(hold(l, pad({ 0: rest })), 'refused');
  hold(l, pad({ 0: rest }, [2]));
  assert.equal(hold(l, pad({ 0: rest })), 'taken');
  hold(l, pad({ 0: rest }, [1]));
  assert.equal(hold(l, pad({ 0: rest })), 'taken');
  hold(l, pad({ 0: rest }, [9]));
  assert.equal(hold(l, pad({ 0: rest })), 'done');
  const layout = M.layoutOf(l);
  same(layout.map, {
    up: { a: 0, v: -1 },
    down: { a: 0, v: 0.14 },
    left: { a: 0, v: 0.71 },
    right: { a: 0, v: -0.43 },
    bomb: { b: 0 },
    laser: { b: 2 },
    back: { b: 1 },
    pause: { b: 9 },
  });
  same(layout.rest, { 0: 3.29 });
  const view = (axes, press) => held(M.standardView(pad(axes, press), layout));
  // At rest nothing is held: neither where the pad rests after use nor at the 0 it reads before its first use.
  same(view({ 0: 3.29 }), []);
  same(view({}), []);
  same(view({ 0: -1 }), [12]);
  same(view({ 0: 0.14 }), [13]);
  same(view({ 0: 0.71 }), [14]);
  same(view({ 0: -0.43 }), [15]);
  // The other axes of that gamepad (its sticks) mean nothing here, the buttons land on the standard numbers.
  same(view({ 0: 3.29, 1: 1, 2: 1 }), []);
  same(view({ 0: 3.29 }, [0, 2, 1, 9]), [0, 2, 1, 9]);
  same(view({ 0: 3.29 }, [5]), []);
  const v = M.standardView(pad({ 0: -1 }), layout);
  same([v.index, v.id, v.axes, v.buttons.length], [0, 'test pad', [0, 0], 17]);
  // What comes out is accepted again when read from storage.
  same(M.validLayout(JSON.parse(JSON.stringify(layout))), JSON.parse(JSON.stringify(layout)));
}
// A stick: two axes, and a trigger sent as an axis that rests at -1 after its first use.
{
  const l = M.startLearning(pad());
  // On its way to the stop the stick is not taken; only where it is held still.
  for (const x of [-0.4, -0.7, -0.9]) assert.equal(hold(l, pad({ 2: x }), 48), 'waiting');
  assert.equal(l.phase, 'press');
  hold(l, pad({ 2: -1 }));
  assert.equal(hold(l, pad()), 'taken');
  for (const [a, x] of [
    [2, 1],
    [1, -1],
    [1, 1],
  ]) {
    hold(l, pad({ [a]: x }));
    assert.equal(hold(l, pad()), 'taken');
  }
  hold(l, pad({ 5: 1 }));
  assert.equal(hold(l, pad({ 5: -1 })), 'taken');
  for (const b of [3, 4]) {
    hold(l, pad({ 5: -1 }, [b]));
    assert.equal(hold(l, pad({ 5: -1 })), 'taken');
  }
  hold(l, pad({ 5: -1 }, [7]));
  assert.equal(hold(l, pad({ 5: -1 })), 'done');
  const layout = M.layoutOf(l),
    view = (axes, press) => held(M.standardView(pad(axes, press), layout));
  same(layout.rest, { 1: 0, 2: 0, 5: -1 });
  same(view({ 5: -1 }), []);
  same(view({}), []);
  // More than half way counts, less does not; a diagonal holds both.
  same(view({ 2: -0.6, 5: -1 }), [12]);
  same(view({ 2: -0.4, 5: -1 }), []);
  same(view({ 1: 0.8, 2: 0.8, 5: -1 }), [13, 15]);
  same(view({ 5: 0.9 }), [0]);
  same(view({ 5: -1 }, [3, 4, 7]), [2, 1, 9]);
}
// Broken or incomplete layouts from storage are not taken over.
{
  const good = Object.fromEntries(M.PAD_ACTIONS.map((a, n) => [a, { b: n }]));
  assert.ok(M.validLayout({ map: good }));
  same(M.validLayout({ map: good, rest: { 1: 0.5, x: 2, 99: 1, 2: 'no' } }).rest, { 1: 0.5 });
  for (const bad of [
    null,
    'x',
    {},
    { map: { ...good, up: undefined } },
    { map: { ...good, up: { b: -1 } } },
    { map: { ...good, up: { b: 1.5 } } },
    { map: { ...good, up: { b: 999 } } },
    { map: { ...good, up: { a: 0 } } },
    { map: { ...good, up: { a: 0, v: Infinity } } },
    { map: { ...good, up: { a: 0, v: '1' } } },
    { map: { ...good, up: { a: 64, v: 1 } } },
  ])
    assert.equal(M.validLayout(bad), null, JSON.stringify(bad));
}
console.log(
  'PASS padmap: learning pad-as-axis, stick and trigger, refused repeats, standard view, layouts from storage.',
);

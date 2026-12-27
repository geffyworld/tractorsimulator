// Saving: damaged data, two tabs, backups, and storage that fails.
const Store = require('../src/store.js'),
  box = () => {
    const m = {};
    return {
      m,
      getItem: k => (k in m ? m[k] : null),
      setItem: (k, v) => {
        m[k] = String(v);
      },
      removeItem: k => {
        delete m[k];
      }
    };
  };
let bad = 0;
const ok = (n, x) => {
    console.log(x ? 'ok  ' : 'FAIL', n);
    if (!x) bad++;
  },
  J = JSON.stringify;

let b = box();
Store.use(b);
ok(
  'typed arrays survive',
  Store.save('x', { a: Uint8Array.of(1, 2), b: Int8Array.of(-1) }) && Store.load('x').a instanceof Uint8Array && Store.load('x').b[0] === -1
);
for (const junk of ['', '{', 'null', '7', '[]', '{"rounds":{},"lessons":3,"skills":{"a":5},"drills":{"b":[1]}}']) {
  b.m['tc.progress'] = junk;
  const p = Store.progress();
  ok(`junk progress ${junk.slice(0, 12)}`, Array.isArray(p.rounds) && !Object.keys(p.drills).length && !Object.keys(p.skills).length);
}
delete b.m['tc.progress'];
const one = Store.progress(),
  two = Store.progress();
Store.update(one, p => {
  p.lessons.a = 1;
});
Store.update(two, p => {
  p.lessons.b = 1;
});
ok('two tabs add to each other', J(Object.keys(Store.progress().lessons)) === '["a","b"]' && two.lessons.a === 1);
Store.update(one, p => p.rounds.push({ id: 'r1', att: 100, won: true, role: 'Friend' }));
const text = Store.backup(),
  c = box();
Store.use(c);
Store.update({}, p => {
  p.lessons.z = 1;
  p.rounds.push({ id: 'r2', att: 50, won: false, role: 'Attacker' });
});
ok(
  'restore adds, and never removes',
  Store.restore(text) && Store.progress().rounds.length === 2 && Store.progress().lessons.z && Store.progress().lessons.a
);
Store.restore(text);
ok('restoring twice counts rounds once', Store.progress().rounds.length === 2);
ok('other text is refused', Store.restore('hello') === null && Store.restore('{"app":"x"}') === null);
c.m['tc.game'] = '{"S":{"phase":"play"}}';
ok('a broken round is dropped', Store.game() === null && !('tc.game' in c.m));
c.m['tc.match'] = '[1]';
ok('a broken match is ignored', Store.match() === null);
let told = 0;
Store.onFail(() => told++);
Store.use({
  getItem() {
    throw Error();
  },
  setItem() {
    throw Error();
  },
  removeItem() {
    throw Error();
  }
});
Store.save('a', 1);
Store.save('a', 1);
Store.drop('a');
ok('blocked storage warns once', told === 1 && Store.game() === null && Store.progress().rounds.length === 0);
process.exit(bad ? 1 : 0);

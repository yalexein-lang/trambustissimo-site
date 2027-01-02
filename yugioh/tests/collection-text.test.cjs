const test = require('node:test');
const assert = require('node:assert/strict');
const { format } = require('../collection-text.js');

const cards = new Map([
  ['46986414', { id: '46986414', name: 'Mago Nero', englishName: 'Dark Magician' }],
  ['89631139', { id: '89631139', name: 'Drago Bianco Occhi Blu', englishName: 'Blue-Eyes White Dragon' }],
  ['00000001', { id: '00000001', name: 'Carta locale', englishName: '' }],
  ['00000002', { id: '00000002', name: 'Nome\nitaliano', englishName: 'Example\nCard' }]
]);
const lookup = id => cards.get(id);

test('Cardmarket exports one English name per line with total copies', () => {
  const result = format({ ids: ['46986414', '89631139', '46986414'], lookup });
  assert.equal(result.text, '2x Dark Magician\n1x Blue-Eyes White Dragon');
  assert.equal(result.total, 3);
  assert.equal(result.distinct, 2);
  assert.deepEqual(result.missing, []);
});

test('physical binder quantities add only to matching existing pockets', () => {
  const result = format({
    ids: ['46986414', '89631139'],
    slots: ['46986414', '46986414', null, '89631139', '12345678'],
    prints: {
      0: { id: '46986414', quantity: 3 }, 1: { id: '46986414', quantity: 8 },
      3: { id: '46986414', quantity: 7 }, 4: { id: '12345678', quantity: 6 }
    }, lookup
  });
  assert.equal(result.text, '3x Dark Magician\n1x Blue-Eyes White Dragon');
  assert.equal(result.total, 4);
});

test('multiple pockets and copies are aggregated without mutating input', () => {
  const ids = ['46986414', '46986414'], slots = [...ids];
  const prints = { 0: { id: ids[0], quantity: 4 }, 1: { id: ids[1], quantity: 2 } };
  const before = JSON.stringify({ ids, slots, prints });
  assert.equal(format({ ids, slots, prints, lookup }).text, '6x Dark Magician');
  assert.equal(JSON.stringify({ ids, slots, prints }), before);
});

test('Italian names remain available when an English name is missing', () => {
  const options = { ids: ['1', '1', '2'], lookup };
  const english = format(options);
  assert.deepEqual(english.missing, [{ id: '00000001', quantity: 2 }]);
  assert.equal(english.text, '1x Example Card');
  const italian = format({ ...options, language: 'italian' });
  assert.equal(italian.text, '2x Carta locale\n1x Nome italiano');
  assert.deepEqual(italian.missing, []);
});

test('unknown cards and invalid IDs are reported instead of silently exported', () => {
  const result = format({ ids: ['12345678', 'invalid'], lookup });
  assert.equal(result.text, '');
  assert.equal(result.total, 2);
  assert.equal(result.missing.length, 2);
});

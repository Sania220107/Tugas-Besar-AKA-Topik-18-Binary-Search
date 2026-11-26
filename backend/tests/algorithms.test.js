'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');

const {
  binarySearchIterative,
  binarySearchRecursive,
  lowerBound,
  upperBound,
  lowerBoundRecursive,
  upperBoundRecursive,
  rangeSearch,
} = require('../src/algorithms/binarySearch');
const { linearSearch, linearRange } = require('../src/algorithms/linearSearch');
const { runBenchmark } = require('../src/services/benchmarkService');
const dataStore = require('../src/services/dataStore');

const base = [10, 20, 30, 40, 50];

for (const [name, fn] of [
  ['iteratif', binarySearchIterative],
  ['rekursif', binarySearchRecursive],
  ['linear', linearSearch],
]) {
  test(`${name}: elemen di awal, tengah, akhir`, () => {
    assert.equal(fn(base, 10).index, 0);
    assert.equal(fn(base, 30).index, 2);
    assert.equal(fn(base, 50).index, 4);
  });

  test(`${name}: elemen tidak ada`, () => {
    for (const t of [5, 25, 55]) {
      const r = fn(base, t);
      assert.equal(r.found, false);
      assert.equal(r.index, -1);
    }
  });

  test(`${name}: array kosong & satu elemen`, () => {
    assert.equal(fn([], 1).found, false);
    assert.equal(fn([7], 7).index, 0);
    assert.equal(fn([7], 8).found, false);
  });

  test(`${name}: array objek dengan key`, () => {
    const objs = [{ price: 1.5 }, { price: 2.5 }, { price: 9.99 }];
    assert.equal(fn(objs, 9.99, 'price').index, 2);
  });
}

test('iteratif dan rekursif memberi hasil & langkah identik (acak)', () => {
  for (let round = 0; round < 300; round++) {
    const n = Math.floor(Math.random() * 60);
    const arr = Array.from({ length: n }, () => Math.floor(Math.random() * 40)).sort((a, b) => a - b);
    const target = Math.floor(Math.random() * 45) - 2;
    const a = binarySearchIterative(arr, target);
    const b = binarySearchRecursive(arr, target);
    assert.equal(a.found, b.found);
    assert.equal(a.steps, b.steps);
    assert.equal(a.found, arr.includes(target));
    if (a.found) assert.equal(arr[a.index], target);
  }
});

test('jumlah langkah <= floor(log2 n) + 1', () => {
  const n = 1_000_000;
  const arr = Array.from({ length: n }, (_, i) => i * 2);
  const limit = Math.floor(Math.log2(n)) + 1;
  for (const t of [0, 1, 500000, 999998, 1999998, 2_000_001, -5]) {
    assert.ok(binarySearchIterative(arr, t).steps <= limit);
    assert.ok(binarySearchRecursive(arr, t).steps <= limit);
  }
});

test('log langkah mencatat low/mid/high', () => {
  const r = binarySearchIterative(base, 40);
  assert.deepEqual(r.log[0], { step: 1, low: 0, mid: 2, high: 4, midValue: 30 });
  assert.equal(r.log.length, r.steps);
  assert.equal(binarySearchIterative(base, 40, null, { trace: false }).log.length, 0);
});

test('lower/upper bound dengan duplikat', () => {
  const arr = [1, 2, 2, 2, 3, 5];
  for (const [lo, up] of [
    [lowerBound, upperBound],
    [lowerBoundRecursive, upperBoundRecursive],
  ]) {
    assert.equal(lo(arr, 2).index, 1);
    assert.equal(up(arr, 2).index, 4);
    assert.equal(lo(arr, 4).index, 5);
    assert.equal(lo(arr, 0).index, 0);
    assert.equal(lo(arr, 9).index, 6);
    assert.equal(up(arr, 9).index, 6);
  }
});

test('rangeSearch = hasil filter biasa, juga untuk linearRange', () => {
  for (let round = 0; round < 300; round++) {
    const n = Math.floor(Math.random() * 50);
    const arr = Array.from({ length: n }, () => Math.floor(Math.random() * 30)).sort((a, b) => a - b);
    const min = Math.floor(Math.random() * 30);
    const max = min + Math.floor(Math.random() * 15);
    const expected = arr.filter((v) => v >= min && v <= max);
    for (const r of [
      rangeSearch(arr, min, max, null, 'iterative'),
      rangeSearch(arr, min, max, null, 'recursive'),
      linearRange(arr, min, max),
    ]) {
      assert.equal(r.count, expected.length);
      assert.deepEqual(arr.slice(r.start, r.end), expected);
    }
  }
});

test('benchmark sintetis: binary jauh lebih sedikit langkah daripada linear', () => {
  const [row] = runBenchmark([5000]);
  assert.ok(row.algorithms.iterative.avgSteps <= row.log2n + 1);
  assert.ok(row.algorithms.linear.avgSteps > row.algorithms.iterative.avgSteps * 10);
  assert.equal(row.cases.tidakAda.linear, 5000);
});

test('dataStore mengurutkan data naik', () => {
  dataStore.setData('price', [
    { id: 1, price: '30.5' },
    { id: 2, price: '10' },
    { id: 3, price: '20' },
  ]);
  assert.deepEqual(
    dataStore.get('price').map((r) => r.id),
    [2, 3, 1]
  );
  assert.equal(dataStore.normalizeField('rating'), 'stars');
  assert.equal(dataStore.normalizeField('title'), null);
});

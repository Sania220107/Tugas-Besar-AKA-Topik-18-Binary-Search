'use strict';

const {
  binarySearchIterative,
  binarySearchRecursive,
} = require('../algorithms/binarySearch');
const { linearSearch } = require('../algorithms/linearSearch');

const NS_PER_US = 1000n;

/**
 * Jalankan fn() sebanyak reps kali, kembalikan rata-rata waktu (mikrodetik).
 */
function timeIt(fn, reps = 1) {
  fn(); // pemanasan (JIT)
  const t0 = process.hrtime.bigint();
  for (let i = 0; i < reps; i++) fn();
  const t1 = process.hrtime.bigint();
  return Number((t1 - t0) / NS_PER_US) / reps + Number((t1 - t0) % NS_PER_US) / 1000 / reps;
}

/** Data sintetis terurut: harga acak 2 desimal. */
const cache = new Map();
function syntheticArray(n) {
  if (cache.has(n)) return cache.get(n);
  const raw = new Array(n);
  for (let i = 0; i < n; i++) raw[i] = Math.round(Math.random() * 99999 + 1) / 100;
  raw.sort((a, b) => a - b);
  const arr = raw.map((price, i) => ({ id: i + 1, price }));
  cache.set(n, arr);
  if (cache.size > 3) cache.delete(cache.keys().next().value); // batasi memori
  return arr;
}

function pickTargets(arr, count) {
  const t = [];
  for (let i = 0; i < count; i++) t.push(arr[Math.floor(Math.random() * arr.length)].price);
  return t;
}

const ALGOS = {
  iterative: (arr, v) => binarySearchIterative(arr, v, 'price', { trace: false }),
  recursive: (arr, v) => binarySearchRecursive(arr, v, 'price', { trace: false }),
  linear: (arr, v) => linearSearch(arr, v, 'price'),
};

/** Jumlah langkah untuk kasus khusus (awal, tengah, akhir, tidak ada). */
function caseSteps(arr) {
  const cases = {
    awal: arr[0].price,
    tengah: arr[Math.floor((arr.length - 1) / 2)].price,
    akhir: arr[arr.length - 1].price,
    tidakAda: -1,
  };
  const out = {};
  for (const [name, target] of Object.entries(cases)) {
    out[name] = {};
    for (const [algo, fn] of Object.entries(ALGOS)) out[name][algo] = fn(arr, target).steps;
  }
  return out;
}

function runOne(n, targetCount = 50) {
  const arr = syntheticArray(n);
  const targets = pickTargets(arr, targetCount);
  const row = { n, log2n: Math.ceil(Math.log2(n)), algorithms: {} };

  for (const [algo, fn] of Object.entries(ALGOS)) {
    // linear lambat pada data besar -> kurangi pengulangan
    const reps = algo === 'linear' ? (n >= 100000 ? 1 : 10) : 200;
    let steps = 0;
    for (const t of targets) steps += fn(arr, t).steps;
    const totalUs = timeIt(() => {
      for (const t of targets) fn(arr, t);
    }, reps);
    row.algorithms[algo] = {
      avgTimeMicros: Number((totalUs / targets.length).toFixed(4)),
      avgSteps: Number((steps / targets.length).toFixed(2)),
    };
  }
  row.cases = caseSteps(arr);
  return row;
}

function runBenchmark(sizes) {
  return sizes.map((n) => runOne(n));
}

module.exports = { timeIt, runBenchmark, runOne, syntheticArray, ALGOS };

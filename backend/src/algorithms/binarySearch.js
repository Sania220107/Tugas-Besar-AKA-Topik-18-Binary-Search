'use strict';

/**
 * Binary Search (iteratif & rekursif) + lower/upper bound.
 *
 * Semua fungsi:
 *  - bekerja pada array TERURUT NAIK (ascending)
 *  - menerima `key`: nama properti jika elemen berupa objek (mis. 'price'),
 *    atau null/undefined jika elemen berupa angka biasa
 *  - menerima opts.trace (default true): rekam log langkah low/mid/high.
 *    Matikan (trace:false) saat benchmark supaya pengukuran waktu adil.
 *
 * Kompleksitas waktu : O(log n)
 * Kompleksitas memori: iteratif O(1), rekursif O(log n) (call stack)
 */

function valueAt(arr, i, key) {
  return key ? arr[i][key] : arr[i];
}

// ---------------------------------------------------------------------------
// 1. BINARY SEARCH ITERATIF  (cari satu posisi yang nilainya == target)
// ---------------------------------------------------------------------------
function binarySearchIterative(arr, target, key, opts = {}) {
  const trace = opts.trace !== false;
  const log = [];
  let low = 0;
  let high = arr.length - 1;
  let steps = 0;

  while (low <= high) {
    const mid = low + Math.floor((high - low) / 2); // aman dari overflow
    const midValue = valueAt(arr, mid, key);
    steps++;
    if (trace) log.push({ step: steps, low, mid, high, midValue });

    if (midValue === target) return { found: true, index: mid, steps, log };
    if (midValue < target) low = mid + 1;
    else high = mid - 1;
  }
  return { found: false, index: -1, steps, log };
}

// ---------------------------------------------------------------------------
// 2. BINARY SEARCH REKURSIF
// ---------------------------------------------------------------------------
function binarySearchRecursive(arr, target, key, opts = {}) {
  const trace = opts.trace !== false;
  const state = { steps: 0, log: [] };

  function recurse(low, high) {
    if (low > high) return -1; // base case: tidak ditemukan
    const mid = low + Math.floor((high - low) / 2);
    const midValue = valueAt(arr, mid, key);
    state.steps++;
    if (trace) state.log.push({ step: state.steps, low, mid, high, midValue });

    if (midValue === target) return mid; // base case: ketemu
    if (midValue < target) return recurse(mid + 1, high);
    return recurse(low, mid - 1);
  }

  const index = recurse(0, arr.length - 1);
  return { found: index !== -1, index, steps: state.steps, log: state.log };
}

// ---------------------------------------------------------------------------
// 3. LOWER BOUND & UPPER BOUND (iteratif)
//    lowerBound : indeks pertama dengan nilai >= target
//    upperBound : indeks pertama dengan nilai >  target
//    (hasil = arr.length bila tidak ada)
// ---------------------------------------------------------------------------
function boundIterative(arr, target, key, strict, opts = {}) {
  const trace = opts.trace !== false;
  const log = [];
  let low = 0;
  let high = arr.length;
  let steps = 0;

  while (low < high) {
    const mid = low + Math.floor((high - low) / 2);
    const midValue = valueAt(arr, mid, key);
    steps++;
    if (trace) log.push({ step: steps, low, mid, high, midValue });

    const goRight = strict ? midValue <= target : midValue < target;
    if (goRight) low = mid + 1;
    else high = mid;
  }
  return { index: low, steps, log };
}

// versi rekursif dari lower/upper bound
function boundRecursive(arr, target, key, strict, opts = {}) {
  const trace = opts.trace !== false;
  const state = { steps: 0, log: [] };

  function recurse(low, high) {
    if (low >= high) return low;
    const mid = low + Math.floor((high - low) / 2);
    const midValue = valueAt(arr, mid, key);
    state.steps++;
    if (trace) state.log.push({ step: state.steps, low, mid, high, midValue });

    const goRight = strict ? midValue <= target : midValue < target;
    return goRight ? recurse(mid + 1, high) : recurse(low, mid);
  }

  const index = recurse(0, arr.length);
  return { index, steps: state.steps, log: state.log };
}

const lowerBound = (arr, target, key, opts) => boundIterative(arr, target, key, false, opts);
const upperBound = (arr, target, key, opts) => boundIterative(arr, target, key, true, opts);
const lowerBoundRecursive = (arr, target, key, opts) => boundRecursive(arr, target, key, false, opts);
const upperBoundRecursive = (arr, target, key, opts) => boundRecursive(arr, target, key, true, opts);

// ---------------------------------------------------------------------------
// 4. PENCARIAN RENTANG [min, max] (inklusif)
//    Hasil: elemen pada indeks start .. end-1  (end eksklusif)
//    mode: 'iterative' | 'recursive'
// ---------------------------------------------------------------------------
function rangeSearch(arr, min, max, key, mode = 'iterative', opts = {}) {
  const lo = mode === 'recursive' ? lowerBoundRecursive : lowerBound;
  const up = mode === 'recursive' ? upperBoundRecursive : upperBound;
  const a = lo(arr, min, key, opts);
  const b = up(arr, max, key, opts);
  const start = a.index;
  const end = Math.max(start, b.index);
  return {
    start,
    end,
    count: end - start,
    steps: a.steps + b.steps,
    log: { lower: a.log, upper: b.log },
  };
}

module.exports = {
  binarySearchIterative,
  binarySearchRecursive,
  lowerBound,
  upperBound,
  lowerBoundRecursive,
  upperBoundRecursive,
  rangeSearch,
};

/* Salinan algoritma untuk browser (sumber asli: backend/src/algorithms). */
(function(){
(function(){var module={exports:{}};
'use strict';

function valueAt(arr, i, key) {
  return key ? arr[i][key] : arr[i];
}

// 1. BINARY SEARCH ITERATIF  (cari satu posisi yang nilainya == target)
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

// 2. BINARY SEARCH REKURSIF
function binarySearchRecursive(arr, target, key, opts = {}) {
  const trace = opts.trace !== false;
  const state = { steps: 0, log: [] };

  function recurse(low, high) {
    if (low > high) return -1; 
    const mid = low + Math.floor((high - low) / 2);
    const midValue = valueAt(arr, mid, key);
    state.steps++;
    if (trace) state.log.push({ step: state.steps, low, mid, high, midValue });

    if (midValue === target) return mid; 
    if (midValue < target) return recurse(mid + 1, high);
    return recurse(low, mid - 1);
  }

  const index = recurse(0, arr.length - 1);
  return { found: index !== -1, index, steps: state.steps, log: state.log };
}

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

// 4. PENCARIAN RENTANG 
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
Object.assign(window.ALGO=window.ALGO||{},module.exports);})();
(function(){var module={exports:{}};
'use strict';

function valueAt(arr, i, key) {
  return key ? arr[i][key] : arr[i];
}

// Cari elemen pertama yang nilainya == target
function linearSearch(arr, target, key) {
  let steps = 0;
  for (let i = 0; i < arr.length; i++) {
    steps++;
    if (valueAt(arr, i, key) === target) {
      return { found: true, index: i, steps, log: [] };
    }
  }
  return { found: false, index: -1, steps, log: [] };
}

// Cari rentang [min, max] pada array terurut dengan memindai satu per satu
function linearRange(arr, min, max, key) {
  let steps = 0;
  let start = -1;
  let end = -1;
  let i = 0;
  for (; i < arr.length; i++) {
    steps++;
    const v = valueAt(arr, i, key);
    if (start === -1 && v >= min) start = i;
    if (v > max) break;
  }
  if (start === -1) start = arr.length; 
  end = Math.max(start, i); 
  return { start, end, count: end - start, steps, log: [] };
}

module.exports = { linearSearch, linearRange };
Object.assign(window.ALGO=window.ALGO||{},module.exports);})();
})();

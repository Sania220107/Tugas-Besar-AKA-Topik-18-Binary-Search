'use strict';

/**
 * Linear Search: pembanding Binary Search. Kompleksitas O(n).
 * Format hasil sengaja sama dengan binarySearch.js supaya mudah dibandingkan.
 */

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
  if (start === -1) start = arr.length; // semua nilai < min
  end = Math.max(start, i); // i = indeks pertama yang > max (atau arr.length)
  return { start, end, count: end - start, steps, log: [] };
}

module.exports = { linearSearch, linearRange };

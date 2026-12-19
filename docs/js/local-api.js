'use strict';
const { binarySearchIterative, binarySearchRecursive, rangeSearch } = window.ALGO;

const MODES = ['iterative', 'recursive'];
const COMPLEXITY = {
  iterative: { time: 'O(log n)', space: 'O(1)' },
  recursive: { time: 'O(log n)', space: 'O(log n)' },
};
const store = { products: [], price: [], stars: [], ready: null };

// CSV
function parseCsv(text) {
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; }
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cur); cur = '';
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = [];
    } else cur += c;
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
  return rows;
}

function loadData() {
  if (store.ready) return store.ready;
  const source = window.PRODUCTS_CSV
    ? Promise.resolve(window.PRODUCTS_CSV)
    : fetch('data/products.csv').then((r) => {
        if (!r.ok) throw new Error('Gagal memuat data/products.csv');
        return r.text();
      });
  store.ready = source.then((text) => {
    const rows = parseCsv(text);
    const head = rows.shift();
    const ix = (n) => head.indexOf(n);
    store.products = rows.map((r, i) => ({
      id: i + 1, title: r[ix('title')], price: Number(r[ix('price')]),
      stars: Number(r[ix('stars')]), reviews: Number(r[ix('reviews')]),
      category: r[ix('category_name')],
    }));
    for (const f of ['price', 'stars']) {
      store[f] = store.products.map((p) => ({ id: p.id, [f]: p[f] })).sort((a, b) => a[f] - b[f] || a.id - b.id);
    }
  });
  return store.ready;
}

// util
const bad = (message) => { throw new Error(message); };
const toNumber = (v) => (v === null || v === undefined || v === '' ? NaN : Number(v));
const now = () => performance.now();
function timeIt(fn, reps) {
  fn();
  const t0 = now();
  for (let i = 0; i < reps; i++) fn();
  return ((now() - t0) * 1000) / reps;
}
function exactSearch(mode, arr, value, field, opts) {
  if (mode === 'iterative') return binarySearchIterative(arr, value, field, opts);
  if (mode === 'recursive') return binarySearchRecursive(arr, value, field, opts);
  return binarySearchRecursive(arr, value, field, opts);
}
function rangeBy(mode, arr, min, max, field, opts) {
  return rangeSearch(arr, min, max, field, mode, opts);
}
function common(q) {
  const alias = { harga: 'price', rating: 'stars' };
  const field = alias[q.get('field') || 'price'] || q.get('field') || 'price';
  if (!['price', 'stars'].includes(field)) bad("field harus 'price' atau 'stars'");
  const mode = q.get('mode') || 'iterative';
  if (!MODES.includes(mode)) bad('mode tidak dikenal');
  return { field, mode, arr: store[field] };
}
const byIds = (ids) => ids.map((id) => store.products[id - 1]);
const repsFor = () => 20000;

const routes = {
  '/api/stats'() {
    const st = (f) => { const a = store[f]; return { count: a.length, min: a[0][f], max: a[a.length - 1][f] }; };
    return { price: st('price'), stars: st('stars') };
  },

  '/api/search'(q) {
    const c = common(q);
    const value = toNumber(q.get('value'));
    if (Number.isNaN(value)) bad('value harus berupa angka');
    const limit = Math.min(Math.max(parseInt(q.get('limit'), 10) || 20, 1), 100);
    const result = exactSearch(c.mode, c.arr, value, c.field, { trace: true });
    const timeMicros = timeIt(() => exactSearch(c.mode, c.arr, value, c.field, { trace: false }), repsFor(c.mode, c.arr.length));
    let count = 0, products = [];
    if (result.found) {
      const r = rangeBy(c.mode, c.arr, value, value, c.field, { trace: false });
      count = r.count;
      products = byIds(c.arr.slice(r.start, Math.min(r.end, r.start + limit)).map((x) => x.id));
    }
    return { field: c.field, value, mode: c.mode, complexity: COMPLEXITY[c.mode], datasetSize: c.arr.length,
      found: result.found, index: result.index, steps: result.steps, log: result.log, timeMicros,
      count, shown: products.length, products };
  },

  '/api/search/range'(q) {
    const c = common(q);
    const min = toNumber(q.get('min')), max = toNumber(q.get('max'));
    if (Number.isNaN(min) || Number.isNaN(max)) bad('min dan max harus berupa angka');
    if (min > max) bad('min tidak boleh lebih besar dari max');
    const limit = Math.min(Math.max(parseInt(q.get('limit'), 10) || 20, 1), 100);
    const page = Math.max(parseInt(q.get('page'), 10) || 1, 1);
    const r = rangeBy(c.mode, c.arr, min, max, c.field, { trace: true });
    const timeMicros = timeIt(() => rangeBy(c.mode, c.arr, min, max, c.field, { trace: false }), repsFor(c.mode, c.arr.length));
    const from = r.start + (page - 1) * limit;
    const ids = from < r.end ? c.arr.slice(from, Math.min(r.end, from + limit)).map((x) => x.id) : [];
    return { field: c.field, min, max, mode: c.mode, complexity: COMPLEXITY[c.mode], datasetSize: c.arr.length,
      total: r.count, page, limit, totalPages: Math.ceil(r.count / limit), steps: r.steps, log: r.log,
      timeMicros, products: byIds(ids) };
  },

  '/api/compare'(q) {
    const c = common(q);
    const value = toNumber(q.get('value'));
    if (Number.isNaN(value)) bad('value harus berupa angka');
    const rows = MODES.map((mode) => {
      const o = { trace: false };
      const r = exactSearch(mode, c.arr, value, c.field, o);
      const avg = timeIt(() => exactSearch(mode, c.arr, value, c.field, o), 20000);
      return { algorithm: mode, found: r.found, steps: r.steps, avgTimeMicros: Number(avg.toFixed(3)), ...COMPLEXITY[mode] };
    });
    return { field: c.field, value, datasetSize: c.arr.length, rows };
  },

  '/api/benchmark'(q) {
    const sizes = (q.get('sizes') || '1,10,100,1000,10000').split(',').map((s) => parseInt(s.trim(), 10));
    if (!sizes.length || sizes.some((n) => !(n >= 1 && n <= 2000000))) bad('ukuran data harus angka 1 sampai 2.000.000');
    return { results: sizes.map(runOne) };
  },
};

function median3(fn, reps) {
  const t = [timeIt(fn, reps), timeIt(fn, reps), timeIt(fn, reps)].sort((x, y) => x - y);
  return t[1];
}
function runOne(n) {
  const raw = new Array(n);
  for (let i = 0; i < n; i++) raw[i] = Math.round(Math.random() * 99999 + 1) / 100;
  raw.sort((a, b) => a - b);
  const arr = raw.map((price, i) => ({ id: i + 1, price }));
  const targets = Array.from({ length: 50 }, () => arr[Math.floor(Math.random() * n)].price);
  const algos = {
    iterative: (a, v) => binarySearchIterative(a, v, 'price', { trace: false }),
    recursive: (a, v) => binarySearchRecursive(a, v, 'price', { trace: false }),
  };
  const row = { n, log2n: Math.ceil(Math.log2(n)), algorithms: {} };
  for (const fn of Object.values(algos)) timeIt(() => { for (const t of targets) fn(arr, t); }, 200);
  const TRIALS = 15, samples = { iterative: [], recursive: [] };
  for (let k = 0; k < TRIALS; k++) {
    for (const [name, fn] of Object.entries(algos)) {
      samples[name].push(timeIt(() => { for (const t of targets) fn(arr, t); }, 400));
    }
  }
  for (const [name, fn] of Object.entries(algos)) {
    let steps = 0;
    for (const t of targets) steps += fn(arr, t).steps;
    const sorted = samples[name].sort((x, y) => x - y);
    const us = sorted[sorted.length >> 1];
    row.algorithms[name] = { avgTimeMicros: Number((us / targets.length).toFixed(4)), avgSteps: Number((steps / targets.length).toFixed(2)) };
  }
  const cases = { awal: arr[0].price, tengah: arr[Math.floor((n - 1) / 2)].price, akhir: arr[n - 1].price, tidakAda: -1 };
  row.cases = {};
  for (const [c, t] of Object.entries(cases)) {
    row.cases[c] = {};
    for (const [name, fn] of Object.entries(algos)) row.cases[c][name] = fn(arr, t).steps;
  }
  return row;
}

async function api(url) {
  await loadData();
  await new Promise((r) => setTimeout(r, 30)); 
  const [path, qs] = url.split('?');
  const handler = routes[path];
  if (!handler) throw new Error('Endpoint tidak dikenal');
  return handler(new URLSearchParams(qs || ''));
}
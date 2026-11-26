'use strict';

const dataStore = require('../services/dataStore');
const repo = require('../repository/productRepository');
const { timeIt } = require('../services/benchmarkService');
const {
  binarySearchIterative,
  binarySearchRecursive,
  rangeSearch,
} = require('../algorithms/binarySearch');
const { linearSearch, linearRange } = require('../algorithms/linearSearch');

const MODES = ['iterative', 'recursive', 'linear'];
const COMPLEXITY = {
  iterative: { time: 'O(log n)', space: 'O(1)' },
  recursive: { time: 'O(log n)', space: 'O(log n)' },
  linear: { time: 'O(n)', space: 'O(1)' },
};

function exactSearch(mode, arr, value, field, opts) {
  if (mode === 'iterative') return binarySearchIterative(arr, value, field, opts);
  if (mode === 'recursive') return binarySearchRecursive(arr, value, field, opts);
  return linearSearch(arr, value, field);
}

function rangeBy(mode, arr, min, max, field, opts) {
  if (mode === 'linear') return linearRange(arr, min, max, field);
  return rangeSearch(arr, min, max, field, mode, opts);
}

function microsSince(t0) {
  return Number(process.hrtime.bigint() - t0) / 1000;
}

/** Validasi bersama: field, mode, dan data store tidak kosong. */
function parseCommon(req, res) {
  const field = dataStore.normalizeField(req.query.field || 'price');
  if (!field) {
    res.status(400).json({ message: "field harus 'price' atau 'stars'" });
    return null;
  }
  const mode = req.query.mode || 'iterative';
  if (!MODES.includes(mode)) {
    res.status(400).json({ message: `mode harus salah satu dari: ${MODES.join(', ')}` });
    return null;
  }
  const arr = dataStore.get(field);
  if (!arr.length) {
    res.status(503).json({ message: 'Data belum diimpor ke database. Jalankan: npm run import -- <file.csv>' });
    return null;
  }
  return { field, mode, arr };
}

function toNumber(v) {
  if (v === undefined || v === '') return NaN;
  return Number(v);
}

// GET /api/search?field=price&value=19.99&mode=iterative
exports.search = async (req, res, next) => {
  try {
    const c = parseCommon(req, res);
    if (!c) return;
    const value = toNumber(req.query.value);
    if (Number.isNaN(value)) return res.status(400).json({ message: 'value harus berupa angka' });
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);

    const t0 = process.hrtime.bigint();
    const result = exactSearch(c.mode, c.arr, value, c.field, { trace: true });
    const timeMicros = microsSince(t0);

    let count = 0;
    let products = [];
    let rangeSteps = 0;
    if (result.found) {
      // ambil semua produk dengan nilai yang sama (duplikat) memakai mode yang sama
      const r = rangeBy(c.mode, c.arr, value, value, c.field, { trace: false });
      rangeSteps = r.steps;
      count = r.count;
      const ids = c.arr.slice(r.start, Math.min(r.end, r.start + limit)).map((x) => x.id);
      products = await repo.findByIds(ids);
    }

    res.json({
      field: c.field,
      value,
      mode: c.mode,
      complexity: COMPLEXITY[c.mode],
      datasetSize: c.arr.length,
      found: result.found,
      index: result.index,
      steps: result.steps,
      log: result.log,
      timeMicros,
      count,
      rangeSteps,
      shown: products.length,
      products,
    });
  } catch (e) {
    next(e);
  }
};

// GET /api/search/range?field=price&min=10&max=50&mode=recursive&page=1&limit=20
exports.range = async (req, res, next) => {
  try {
    const c = parseCommon(req, res);
    if (!c) return;
    const min = toNumber(req.query.min);
    const max = toNumber(req.query.max);
    if (Number.isNaN(min) || Number.isNaN(max)) return res.status(400).json({ message: 'min dan max harus berupa angka' });
    if (min > max) return res.status(400).json({ message: 'min tidak boleh lebih besar dari max' });
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);

    const t0 = process.hrtime.bigint();
    const r = rangeBy(c.mode, c.arr, min, max, c.field, { trace: true });
    const timeMicros = microsSince(t0);

    const from = r.start + (page - 1) * limit;
    const to = Math.min(r.end, from + limit);
    const ids = from < r.end ? c.arr.slice(from, to).map((x) => x.id) : [];
    const products = await repo.findByIds(ids);

    res.json({
      field: c.field,
      min,
      max,
      mode: c.mode,
      complexity: COMPLEXITY[c.mode],
      datasetSize: c.arr.length,
      start: r.start,
      end: r.end,
      total: r.count,
      page,
      limit,
      totalPages: Math.ceil(r.count / limit),
      steps: r.steps,
      log: r.log,
      timeMicros,
      products,
    });
  } catch (e) {
    next(e);
  }
};

// GET /api/compare?field=price&value=19.99
exports.compare = async (req, res, next) => {
  try {
    const c = parseCommon(req, res);
    if (!c) return;
    const value = toNumber(req.query.value);
    if (Number.isNaN(value)) return res.status(400).json({ message: 'value harus berupa angka' });

    const n = c.arr.length;
    const rows = [];
    for (const mode of MODES) {
      const opts = { trace: false };
      const r = exactSearch(mode, c.arr, value, c.field, opts);
      const reps = mode === 'linear' ? (n > 100000 ? 3 : 30) : 2000;
      const avg = timeIt(() => exactSearch(mode, c.arr, value, c.field, opts), reps);
      rows.push({
        algorithm: mode,
        found: r.found,
        steps: r.steps,
        avgTimeMicros: Number(avg.toFixed(3)),
        ...COMPLEXITY[mode],
      });
    }

    // pembanding: query SQL (memakai index database)
    const s0 = process.hrtime.bigint();
    const hit = await repo.findOneByValue(c.field, value);
    const sqlMicros = microsSince(s0);
    rows.push({
      algorithm: 'sql-query',
      found: !!hit,
      steps: null,
      avgTimeMicros: Number(sqlMicros.toFixed(3)),
      time: 'B-Tree index (DB)',
      space: '-',
      note: 'sekali jalan, sudah termasuk round-trip ke database',
    });

    res.json({ field: c.field, value, datasetSize: n, rows });
  } catch (e) {
    next(e);
  }
};

// GET /api/stats
exports.stats = (req, res) => {
  res.json(dataStore.info());
};

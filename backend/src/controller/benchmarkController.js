'use strict';

const { runBenchmark } = require('../services/benchmarkService');

const DEFAULT_SIZES = [1000, 10000, 100000, 1000000];
const MAX_SIZE = 2000000;

// GET /api/benchmark?sizes=1000,10000,100000,1000000
exports.benchmark = (req, res, next) => {
  try {
    let sizes = DEFAULT_SIZES;
    if (req.query.sizes) {
      sizes = String(req.query.sizes)
        .split(',')
        .map((s) => parseInt(s, 10))
        .filter((n) => Number.isInteger(n) && n >= 2 && n <= MAX_SIZE)
        .slice(0, 6);
      if (!sizes.length) return res.status(400).json({ message: `sizes: daftar angka 2..${MAX_SIZE}, dipisah koma` });
    }
    res.json({
      note: 'Data sintetis terurut (harga acak). Tiap angka = rata-rata 50 target acak.',
      results: runBenchmark(sizes),
    });
  } catch (e) {
    next(e);
  }
};

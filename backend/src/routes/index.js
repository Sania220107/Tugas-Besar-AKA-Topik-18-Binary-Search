'use strict';

const express = require('express');
const search = require('../controller/searchController');
const bench = require('../controller/benchmarkController');

const router = express.Router();

router.get('/search', search.search);
router.get('/search/range', search.range);
router.get('/compare', search.compare);
router.get('/benchmark', bench.benchmark);
router.get('/stats', search.stats);

module.exports = router;

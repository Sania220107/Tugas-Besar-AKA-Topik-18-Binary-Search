'use strict';
require('dotenv').config();

const path = require('path');
const express = require('express');
const cors = require('cors');

const db = require('./src/models');
const routes = require('./src/routes');
const dataStore = require('./src/services/dataStore');
const repo = require('./src/repository/productRepository');

const app = express();
app.use(cors());
app.use(express.json());
app.use('/api', routes);
app.use(express.static(path.join(__dirname, 'public')));

// penanganan error terpusat
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: 'Terjadi kesalahan server', detail: err.message });
});

const PORT = process.env.PORT || 3000;

async function start() {
  try {
    await db.sequelize.authenticate();
    console.log('Koneksi database OK, memuat data ke memori...');
    const t0 = Date.now();
    const info = await dataStore.loadFromRepository(repo);
    console.log(`Data dimuat dalam ${Date.now() - t0} ms:`, JSON.stringify(info));
    if (!info.price.count) console.warn('Tabel Products masih kosong. Jalankan: npm run import -- <file.csv>');
  } catch (e) {
    // server tetap jalan supaya halaman Benchmark (data sintetis) masih bisa dipakai
    console.warn('Gagal memuat data dari database:', e.message);
  }
  app.listen(PORT, () => console.log(`Server berjalan di http://localhost:${PORT}`));
}

start();

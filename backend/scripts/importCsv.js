'use strict';
/**
 * Import CSV ke tabel Products (streaming, per batch).
 *
 * Pemakaian:
 *   node scripts/importCsv.js <file.csv> [jumlahBarisMaks] [--reset]
 *
 * Contoh:
 *   node scripts/importCsv.js ../data/products_clean.csv 10000 --reset
 *
 * Kolom yang dibaca (nama header): title, price, stars, reviews, category_name (opsional).
 * Baris dengan harga <= 0, rating <= 0, atau judul kosong dibuang.
 */
require('dotenv').config();

const fs = require('fs');
const csv = require('csv-parser');
const db = require('../src/models');

const BATCH = 2000;

function num(v) {
  const n = Number(String(v ?? '').replace(/[^0-9.\-]/g, ''));
  return Number.isFinite(n) ? n : NaN;
}

async function main() {
  const args = process.argv.slice(2);
  const reset = args.includes('--reset');
  const rest = args.filter((a) => !a.startsWith('--'));
  const file = rest[0];
  const limit = rest[1] ? parseInt(rest[1], 10) : Infinity;

  if (!file || !fs.existsSync(file)) {
    console.error('Pemakaian: node scripts/importCsv.js <file.csv> [jumlahBarisMaks] [--reset]');
    process.exit(1);
  }

  await db.sequelize.authenticate();
  if (reset) {
    await db.Product.destroy({ where: {}, truncate: true });
    console.log('Tabel Products dikosongkan.');
  }

  const stream = fs
    .createReadStream(file)
    .pipe(csv({ mapHeaders: ({ header }) => header.replace(/^﻿/, '').trim() }));

  let batch = [];
  let read = 0;
  let inserted = 0;
  let skipped = 0;
  const t0 = Date.now();

  const flush = async () => {
    if (!batch.length) return;
    await db.Product.bulkCreate(batch, { validate: false });
    inserted += batch.length;
    batch = [];
    if (inserted % 20000 < BATCH) console.log(`  ${inserted} baris masuk...`);
  };

  // for await memberi backpressure otomatis (aman untuk file jutaan baris)
  for await (const row of stream) {
    read++;
    const title = String(row.title ?? '').trim();
    const price = num(row.price);
    const stars = num(row.stars);
    const reviews = Math.max(0, Math.round(num(row.reviews)) || 0);

    if (!title || !(price > 0) || !(stars > 0) || price >= 1e8) {
      skipped++;
      continue;
    }
    batch.push({
      title: title.slice(0, 2000),
      price,
      stars,
      reviews,
      category: (row.category_name || row.category || null) && String(row.category_name || row.category).slice(0, 255),
    });
    if (batch.length >= BATCH) await flush();
    if (inserted + batch.length >= limit) break;
  }
  await flush();

  console.log(`Selesai: dibaca ${read}, masuk ${inserted}, dibuang ${skipped}, ${((Date.now() - t0) / 1000).toFixed(1)} detik.`);
  await db.sequelize.close();
}

main().catch((e) => {
  console.error('Import gagal:', e.message);
  process.exit(1);
});

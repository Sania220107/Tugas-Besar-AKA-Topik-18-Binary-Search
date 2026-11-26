'use strict';
/**
 * Membuat CSV produk SINTETIS untuk uji coba (kalau dataset Kaggle belum siap).
 *
 * Pemakaian:
 *   node scripts/generateSampleCsv.js [jumlah=10000] [output=../data/sample_products.csv]
 *
 * Catatan: ini HANYA data uji. Untuk laporan, pakai dataset asli dari Kaggle.
 */
const fs = require('fs');
const path = require('path');

const n = parseInt(process.argv[2], 10) || 10000;
const out = process.argv[3] || path.join(__dirname, '..', '..', 'data', 'sample_products.csv');

const brands = ['Anker', 'Logitech', 'Samsung', 'Sony', 'JBL', 'Philips', 'Xiaomi', 'Baseus', 'Ugreen', 'Razer'];
const items = ['Wireless Mouse', 'USB-C Cable', 'Bluetooth Speaker', 'Gaming Keyboard', 'Phone Case', 'Power Bank', 'Webcam', 'Headphones', 'Monitor Stand', 'LED Desk Lamp'];
const cats = ['Electronics', 'Computers', 'Accessories', 'Home Office', 'Audio'];

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

async function main() {
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const ws = fs.createWriteStream(out);
  ws.write('title,price,stars,reviews,category_name\n');
  for (let i = 1; i <= n; i++) {
    const title = `${pick(brands)} ${pick(items)} Model ${i}`;
    const price = (Math.exp(rnd(Math.log(2), Math.log(900)))).toFixed(2); // condong ke harga murah
    const stars = (Math.round(rnd(10, 50)) / 10).toFixed(1); // 1.0 - 5.0 (banyak duplikat)
    const reviews = Math.floor(Math.exp(rnd(0, 10)));
    if (!ws.write(`${title},${price},${stars},${reviews},${pick(cats)}\n`)) {
      await new Promise((r) => ws.once('drain', r));
    }
  }
  await new Promise((r) => ws.end(r));
  console.log(`Dibuat ${n} baris -> ${path.resolve(out)}`);
}

main();

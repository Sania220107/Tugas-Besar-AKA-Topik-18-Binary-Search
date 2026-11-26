'use strict';

/**
 * Data store di memori: array TERURUT {id, <field>} untuk Binary Search.
 * Database hanya dipakai untuk menyimpan data & mengambil detail produk;
 * pencarian dijalankan oleh algoritma buatan sendiri pada array ini.
 */

const FIELDS = ['price', 'stars'];
const ALIAS = { harga: 'price', rating: 'stars' };

const store = { price: [], stars: [], loadedAt: null };

function normalizeField(field) {
  const f = ALIAS[field] || field;
  return FIELDS.includes(f) ? f : null;
}

function sortAsc(arr, field) {
  // tie-breaker id agar urutan deterministik
  return arr.sort((a, b) => a[field] - b[field] || a.id - b.id);
}

function setData(field, rows) {
  store[field] = sortAsc(
    rows.map((r) => ({ id: Number(r.id), [field]: Number(r[field]) })),
    field
  );
}

async function loadFromRepository(repo) {
  for (const field of FIELDS) {
    setData(field, await repo.getKeys(field));
  }
  store.loadedAt = new Date();
  return info();
}

function get(field) {
  return store[field];
}

function info() {
  const stat = (f) => {
    const a = store[f];
    return {
      count: a.length,
      min: a.length ? a[0][f] : null,
      max: a.length ? a[a.length - 1][f] : null,
    };
  };
  return { loadedAt: store.loadedAt, price: stat('price'), stars: stat('stars') };
}

module.exports = { FIELDS, normalizeField, setData, loadFromRepository, get, info };

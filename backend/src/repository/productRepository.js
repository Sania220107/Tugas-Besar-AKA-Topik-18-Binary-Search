'use strict';

const db = require('../models');
const { Product } = db;

/** Ambil id + kolom kunci (price/stars) untuk dimuat ke data store. */
async function getKeys(field) {
  return Product.findAll({ attributes: ['id', field], order: [[field, 'ASC'], ['id', 'ASC']], raw: true });
}

/** Ambil detail produk berdasarkan daftar id, urutannya mengikuti daftar id. */
async function findByIds(ids) {
  if (!ids.length) return [];
  const rows = await Product.findAll({
    where: { id: ids },
    attributes: ['id', 'title', 'price', 'stars', 'reviews', 'category'],
    raw: true,
  });
  const map = new Map(rows.map((r) => [r.id, r]));
  return ids
    .map((id) => map.get(id))
    .filter(Boolean)
    .map((r) => ({ ...r, price: Number(r.price), stars: Number(r.stars) }));
}

/** Pembanding: query SQL biasa (memakai index database, bukan algoritma kita). */
async function findOneByValue(field, value) {
  return Product.findOne({ where: { [field]: value }, attributes: ['id'], raw: true });
}

async function count() {
  return Product.count();
}

module.exports = { getKeys, findByIds, findOneByValue, count };

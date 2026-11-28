let lastQuery = null;

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
const fmt = (n, d = 2) => (n === null || n === undefined ? '-' : Number(n).toLocaleString('id-ID', { maximumFractionDigits: d }));
const modeName = { iterative:'Binary Search iteratif', recursive:'Binary Search rekursif', linear:'Linear Search', 'sql-query':'Query SQL' };
const FIELD = {
  price: { label:'harga', show:(v) => '$' + fmt(v), help:'Contoh: 19.99' },
  stars: { label:'rating', show:(v) => fmt(v, 1) + ' bintang', help:'Rating antara 1.0 dan 5.0, contoh 4.5' },
};

async function api(url) {
  const res = await fetch(url);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Terjadi kesalahan');
  return data;
}
function showError(text) { const m = $('msg'); m.textContent = text || ''; m.classList.toggle('hidden', !text); }
function chip(text, cls = '') { return `<span class="chip ${cls}">${esc(text)}</span>`; }

function showTab(t) {
  const exact = t === 'exact';
  $('exactForm').classList.toggle('hidden', !exact);
  $('rangeForm').classList.toggle('hidden', exact);
  $('tabExact').setAttribute('aria-selected', exact);
  $('tabRange').setAttribute('aria-selected', !exact);
  showError('');
}
$('fField').addEventListener('change', () => { $('fHelp').textContent = FIELD[$('fField').value].help; });

function example(kind, field, a, b) {
  showTab(kind);
  if (kind === 'exact') { $('fField').value = field; $('fHelp').textContent = FIELD[field].help; $('fValue').value = a; }
  else { $('rField').value = field; $('rMin').value = a; $('rMax').value = b; }
}

async function loadStats() {
  try {
    const s = await api('/api/stats');
    if (!s.price.count) { $('stats').innerHTML = '<div class="stat"><small>Status</small><strong>Database masih kosong</strong></div>'; return; }
    $('stats').innerHTML =
      `<div class="stat"><small>Jumlah produk</small><strong>${fmt(s.price.count, 0)}</strong></div>` +
      `<div class="stat"><small>Rentang harga</small><strong>$${fmt(s.price.min)} - $${fmt(s.price.max)}</strong></div>` +
      `<div class="stat"><small>Rentang rating</small><strong>${Number(s.stars.min).toFixed(1)} - ${Number(s.stars.max).toFixed(1)}</strong></div>`;
  } catch (e) { $('stats').innerHTML = `<div class="stat"><small>Gagal memuat</small><strong>${esc(e.message)}</strong></div>`; }
}

function renderProducts(list) {
  $('products').innerHTML = '<tr><th>ID</th><th>Nama produk</th><th class="r">Harga</th><th class="r">Rating</th><th class="r">Ulasan</th></tr>' +
    (list.length ? list.map((p) => `<tr><td>${p.id}</td><td>${esc(p.title)}</td><td class="r">$${fmt(p.price)}</td><td class="r">${fmt(p.stars, 1)}</td><td class="r">${fmt(p.reviews, 0)}</td></tr>`).join('')
      : '<tr><td colspan="5">Tidak ada produk yang cocok.</td></tr>');
}

function direction(midValue, target) {
  if (target === undefined) return '';
  if (midValue === target) return 'Sama dengan yang dicari: ketemu!';
  return midValue < target ? `${fmt(midValue)} lebih kecil dari ${fmt(target)}, lanjut ke kanan` : `${fmt(midValue)} lebih besar dari ${fmt(target)}, lanjut ke kiri`;
}

function traceRows(rows, n, target) {
  const pct = (i) => Math.max(0, Math.min(100, (i / Math.max(n, 1)) * 100));
  return '<tr><th>Langkah</th><th>low</th><th>mid</th><th>high</th><th>Bagian data yang masih dicari</th><th>Nilai di mid</th>' + (target !== undefined ? '<th>Keputusan</th>' : '') + '</tr>' +
    rows.map((r) => {
      const l = pct(r.low), w = Math.max(pct(r.high + 1) - l, 0.6), m = pct(r.mid);
      return `<tr><td>${r.step}</td><td class="r mono">${r.low}</td><td class="r mono">${r.mid}</td><td class="r mono">${r.high}</td>` +
        `<td><div class="track"><div class="win" style="left:${l}%;width:${w}%"></div><div class="mid" style="left:calc(${m}% - 2px)"></div></div></td>` +
        `<td class="r">${fmt(r.midValue)}</td>` + (target !== undefined ? `<td>${esc(direction(r.midValue, target))}</td>` : '') + '</tr>';
    }).join('');
}

function renderTrace(log, n, mode, target) {
  const box = $('traceBox');
  if (mode === 'linear') {
    $('traceSub').textContent = 'Linear Search tidak punya langkah low/mid/high: ia memeriksa data satu per satu dari awal sampai ketemu. Pilih Binary Search untuk melihat langkahnya.';
    $('trace').innerHTML = '';
    box.classList.remove('hidden');
    return;
  }
  const isRange = !Array.isArray(log);
  const total = isRange ? log.lower.length + log.upper.length : log.length;
  if (!total) { box.classList.add('hidden'); return; }
  $('traceSub').textContent = isRange
    ? 'Pencarian rentang menjalankan Binary Search dua kali: untuk batas bawah (lower bound) dan batas atas (upper bound). Tiap langkah membuang separuh data.'
    : `Tiap langkah memeriksa titik tengah, lalu membuang separuh data. Dari ${fmt(n, 0)} data, hanya butuh ${total} langkah.`;
  $('trace').innerHTML = isRange
    ? '<tr><th colspan="7">Batas bawah (lower bound)</th></tr>' + traceRows(log.lower, n).replace(/^/, '') +
      '<tr><th colspan="7">Batas atas (upper bound)</th></tr>' + traceRows(log.upper, n)
    : traceRows(log, n, target);
  box.classList.remove('hidden');
}

function showResults(summaryHtml, ok, chipsHtml, products, pagerHtml) {
  $('resultBox').classList.remove('hidden');
  $('compareBox').classList.add('hidden');
  $('summary').className = 'callout ' + (ok ? 'ok' : 'bad');
  $('summary').innerHTML = summaryHtml;
  $('chips').innerHTML = chipsHtml;
  renderProducts(products);
  $('pager').innerHTML = pagerHtml || '';
  $('resultBox').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

$('exactForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  showError('');
  try {
    const q = new URLSearchParams({ field: $('fField').value, mode: $('fMode').value, value: $('fValue').value });
    const d = await api('/api/search?' + q);
    const f = FIELD[d.field];
    const summary = d.found
      ? `Ditemukan <b>${fmt(d.count, 0)} produk</b> dengan ${f.label} <b>${f.show(d.value)}</b>. ${modeName[d.mode]} menemukannya dalam <b>${d.steps} langkah</b> dari ${fmt(d.datasetSize, 0)} data.` +
        (d.mode === 'linear' ? ' Linear Search memeriksa satu per satu dari awal.' : '')
      : `Tidak ada produk dengan ${f.label} <b>${f.show(d.value)}</b>. ${modeName[d.mode]} butuh <b>${d.steps} langkah</b> untuk memastikannya dari ${fmt(d.datasetSize, 0)} data.`;
    showResults(summary, d.found,
      chip(d.found ? 'DITEMUKAN' : 'TIDAK DITEMUKAN', d.found ? 'ok' : 'bad') + chip(modeName[d.mode]) + chip(`${d.steps} langkah`) +
      chip(`${fmt(d.timeMicros, 1)} mikrodetik`) + chip(`Kompleksitas ${d.complexity.time}`) + (d.found ? chip(`Menampilkan ${d.shown} dari ${fmt(d.count, 0)}`) : ''),
      d.products);
    renderTrace(d.log, d.datasetSize, d.mode, d.value);
  } catch (err) { showError(err.message); }
});

async function loadRange(page = 1) {
  const q = new URLSearchParams({ ...lastQuery, page, limit: 20 });
  const d = await api('/api/search/range?' + q);
  const f = FIELD[d.field];
  const summary = d.total
    ? `Ada <b>${fmt(d.total, 0)} produk</b> dengan ${f.label} antara <b>${f.show(d.min)}</b> dan <b>${f.show(d.max)}</b>. ${modeName[d.mode]} menemukannya dalam <b>${d.steps} langkah</b> dari ${fmt(d.datasetSize, 0)} data.`
    : `Tidak ada produk dengan ${f.label} antara <b>${f.show(d.min)}</b> dan <b>${f.show(d.max)}</b>.`;
  const pager = d.total
    ? `<button class="ghost" ${page <= 1 ? 'disabled' : ''} onclick="loadRange(${page - 1})">Sebelumnya</button>
       <span>Halaman ${d.page} dari ${d.totalPages}</span>
       <button class="ghost" ${page >= d.totalPages ? 'disabled' : ''} onclick="loadRange(${page + 1})">Berikutnya</button>` : '';
  showResults(summary, d.total > 0,
    chip(d.total ? `${fmt(d.total, 0)} PRODUK` : 'TIDAK ADA', d.total ? 'ok' : 'bad') + chip(modeName[d.mode]) + chip(`${d.steps} langkah`) +
    chip(`${fmt(d.timeMicros, 1)} mikrodetik`) + chip(`Kompleksitas ${d.complexity.time}`),
    d.products, pager);
  renderTrace(d.log, d.datasetSize, d.mode);
}

$('rangeForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  showError('');
  lastQuery = { field: $('rField').value, mode: $('rMode').value, min: $('rMin').value, max: $('rMax').value };
  try { await loadRange(1); } catch (err) { showError(err.message); }
});

async function compare() {
  if ($('fValue').value === '') return showError('Isi angka yang dicari dulu, lalu klik Bandingkan.');
  showError('');
  try {
    const q = new URLSearchParams({ field: $('fField').value, value: $('fValue').value });
    const d = await api('/api/compare?' + q);
    $('compareBox').classList.remove('hidden');
    const L = (v) => Math.log10(v + 1);
    const maxSteps = Math.max(...d.rows.map((r) => L(r.steps || 0)), 0.001);
    const maxTime = Math.max(...d.rows.map((r) => L(r.avgTimeMicros)), 0.001);
    const bestTime = Math.min(...d.rows.filter((r) => r.algorithm !== 'sql-query').map((r) => r.avgTimeMicros));
    $('compareTable').innerHTML = '<tr><th>Metode</th><th>Ketemu?</th><th class="r">Langkah</th><th style="min-width:120px">Langkah (batang)</th><th class="r">Waktu (µs)</th><th style="min-width:120px">Waktu (batang)</th><th>Kompleksitas</th></tr>' +
      d.rows.map((r) => {
        const cls = r.algorithm === 'linear' ? 'lin' : r.algorithm === 'sql-query' ? 'sql' : '';
        const best = r.algorithm !== 'sql-query' && r.avgTimeMicros === bestTime;
        return `<tr><td class="${best ? 'best' : ''}">${modeName[r.algorithm]}${best ? '<span class="tag">tercepat</span>' : ''}</td><td>${r.found ? 'Ya' : 'Tidak'}</td>` +
          `<td class="r">${r.steps ?? '-'}</td><td>${r.steps != null ? `<div class="cbar ${cls}" style="width:${Math.max(L(r.steps) / maxSteps * 100, 3)}%"></div>` : ''}</td>` +
          `<td class="r">${fmt(r.avgTimeMicros, 3)}</td><td><div class="cbar ${cls}" style="width:${Math.max(L(r.avgTimeMicros) / maxTime * 100, 3)}%"></div></td>` +
          `<td>${esc(r.time)}</td></tr>`;
      }).join('');
    $('compareBox').scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (err) { showError(err.message); }
}

/* ===== grafik garis SVG (skala log), tanpa library luar ===== */
const SERIES = {
  iterative: { name:'Binary iteratif', color:'#FFB162', dash:'',    shape:'circle' },
  recursive: { name:'Binary rekursif', color:'#EEE9DF', dash:'6 4', shape:'square' },
  linear:    { name:'Linear Search',   color:'#E5836A', dash:'',    shape:'triangle' },
};
function marker(shape, x, y, color) {
  if (shape === 'square') return `<rect x="${x - 4}" y="${y - 4}" width="8" height="8" fill="${color}"/>`;
  if (shape === 'triangle') return `<polygon points="${x},${y - 5} ${x + 5},${y + 4} ${x - 5},${y + 4}" fill="${color}"/>`;
  return `<circle cx="${x}" cy="${y}" r="4.5" fill="${color}"/>`;
}
function legendHtml() {
  return Object.values(SERIES).map((s) => `<span><svg width="26" height="12" aria-hidden="true"><line x1="0" y1="6" x2="20" y2="6" stroke="${s.color}" stroke-width="2.5" ${s.dash ? `stroke-dasharray="${s.dash}"` : ''}/>${marker(s.shape, 13, 6, s.color).replace(/\b(cx|cy|x|y)="([\d.-]+)"/g, (m) => m)}</svg> ${s.name}</span>`).join('');
}
function lineChart(el, labels, keys, valuesOf, yTitle) {
  const W = 560, H = 310, m = { l: 62, r: 34, t: 14, b: 54 };
  const all = keys.flatMap((k) => valuesOf(k)).filter((v) => v > 0);
  let lo = Math.floor(Math.log10(Math.min(...all))), hi = Math.ceil(Math.log10(Math.max(...all)));
  if (hi === lo) hi = lo + 1;
  const X = (i) => m.l + (labels.length === 1 ? 0.5 : i / (labels.length - 1)) * (W - m.l - m.r);
  const Y = (v) => m.t + (1 - (Math.log10(Math.max(v, 10 ** lo)) - lo) / (hi - lo)) * (H - m.t - m.b);
  let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(yTitle)}">`;
  for (let k = lo; k <= hi; k++) {
    const y = Y(10 ** k);
    svg += `<line x1="${m.l}" x2="${W - m.r}" y1="${y}" y2="${y}" stroke="#C9C1B1" stroke-opacity=".25"/><text x="${m.l - 8}" y="${y + 4}" text-anchor="end">${fmt(10 ** k, 4)}</text>`;
  }
  labels.forEach((l, i) => { svg += `<text x="${X(i)}" y="${H - m.b + 18}" text-anchor="middle">${esc(l)}</text>`; });
  svg += `<text x="${(m.l + W - m.r) / 2}" y="${H - 8}" text-anchor="middle">n (jumlah data)</text>`;
  svg += `<text transform="translate(14 ${(m.t + H - m.b) / 2}) rotate(-90)" text-anchor="middle">${esc(yTitle)}</text>`;
  for (const k of keys) {
    const s = SERIES[k], vals = valuesOf(k);
    svg += `<polyline fill="none" stroke="${s.color}" stroke-width="2.5" ${s.dash ? `stroke-dasharray="${s.dash}"` : ''} points="${vals.map((v, i) => `${X(i)},${Y(v)}`).join(' ')}"/>`;
    vals.forEach((v, i) => { svg += marker(s.shape, X(i), Y(v), s.color); });
  }
  el.innerHTML = svg + '</svg>';
}

async function runBenchmark() {
  $('bBtn').disabled = true;
  const bm = $('bMsg');
  bm.className = 'callout'; bm.textContent = 'Sedang menjalankan... (1 juta data bisa memakan beberapa detik)';
  try {
    const d = await api('/api/benchmark?sizes=' + encodeURIComponent($('bSizes').value));
    bm.classList.add('hidden');
    $('bOut').classList.remove('hidden');
    const rows = d.results, keys = ['iterative', 'recursive', 'linear'];
    const labels = rows.map((r) => fmt(r.n, 0));
    $('lgTime').innerHTML = $('lgSteps').innerHTML = legendHtml();
    lineChart($('chartTime'), labels, keys, (k) => rows.map((r) => r.algorithms[k].avgTimeMicros), 'Waktu (mikrodetik)');
    lineChart($('chartSteps'), labels, keys, (k) => rows.map((r) => r.algorithms[k].avgSteps), 'Langkah');

    $('bTable').innerHTML = '<tr><th class="r">n</th><th class="r">log₂ n</th>' + keys.map((k) => `<th class="r">${SERIES[k].name}<br><small>waktu µs | langkah</small></th>`).join('') + '</tr>' +
      rows.map((r) => `<tr><td class="r">${fmt(r.n, 0)}</td><td class="r">${r.log2n}</td>` + keys.map((k) => `<td class="r">${fmt(r.algorithms[k].avgTimeMicros, 3)} | ${fmt(r.algorithms[k].avgSteps, 1)}</td>`).join('') + '</tr>').join('');

    const last = rows[rows.length - 1];
    $('bCasesTitle').textContent = `Langkah pada kasus khusus (n = ${fmt(last.n, 0)})`;
    const names = { awal:'Angka ada di paling awal', tengah:'Angka ada di tengah', akhir:'Angka ada di paling akhir', tidakAda:'Angka tidak ada' };
    $('bCases').innerHTML = '<tr><th>Kasus</th>' + keys.map((k) => `<th class="r">${SERIES[k].name}</th>`).join('') + '</tr>' +
      Object.entries(last.cases).map(([c, v]) => `<tr><td>${names[c]}</td>` + keys.map((k) => `<td class="r">${fmt(v[k], 0)}</td>`).join('') + '</tr>').join('');
  } catch (err) { bm.className = 'callout err'; bm.textContent = err.message; }
  $('bBtn').disabled = false;
}

loadStats();
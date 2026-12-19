# Binary Search: Iteratif vs Rekursif

Tugas Besar Analisis Kompleksitas Algoritma, Topik 18, **Kelompok 7**

## Anggota Kelompok

| Nama | NIM |
|---|---|
| Rista Sania Putri | 109082530026 |
| Sarah Maulidya Natasyah | 109082530023 |
| Nawwar Ulayya Frodine | 109082500153 |

## Demo

Web: https://sania220107.github.io/Tugas-Besar-AKA-Topik-18-Binary-Search/

Semua pencarian berjalan di browser. Data 10.000 produk (Amazon Products 2023, Kaggle) dimuat dari `docs/data/products.csv`, diurutkan, lalu dicari dengan Binary Search iteratif dan Binary Search rekursif. Fitur yang tersedia:

- Pencarian harga atau rating, angka tepat maupun rentang.
- Pilihan algoritma: iteratif atau rekursif.
- Perbandingan jumlah langkah dan waktu iteratif vs rekursif.
- Pengujian running time untuk berbagai ukuran data (tabel dan grafik).


## Isi repositori

- `docs/index.html` : tampilan
- `docs/js/algorithms.js` : Binary Search (iteratif, rekursif, lower/upper bound, rentang)
- `docs/js/local-api.js` : memuat CSV, mengurutkan, menjalankan pencarian, perbandingan, dan benchmark
- `docs/js/data.js` : data yang sama dalam bentuk JavaScript, agar situs juga jalan saat dibuka langsung dari file
- `docs/data/products.csv` : dataset (CSV)

## Analisis singkat

- Waktu: O(log n) untuk iteratif dan rekursif, dengan rekurens T(n) = T(n/2) + O(1).
- Memori: iteratif O(1), rekursif O(log n) karena tumpukan pemanggilan.
- Kasus terbaik 1 langkah (target di tengah), kasus terburuk sekitar ⌊log₂ n⌋ + 1 langkah.

## Catatan

- Dataset: [Amazon Products 2023](https://www.kaggle.com/datasets/asaniczka/amazon-products-dataset-2023-1-4m-products), sampel bersih 10.000 baris.
- Benchmark untuk ukuran besar (hingga 1 juta) memakai data sintetis terurut.
- Jumlah langkah selalu sama di semua perangkat; waktu eksekusi bisa berbeda.
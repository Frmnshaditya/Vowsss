# Website Loading Screen Animation

Paket file animasi *loading screen* siap pakai.

## Struktur File
- `index.html` — Struktur halaman dan elemen SVG vektor logo
- `style.css` — Styling layar penuh, efek neon, dan keyframes animasi
- `script.js` — Interaksi lirikan mata mengikuti kursor, kedipan mata alami, serta indikator progres 0%–100%

## Cara Penggunaan
1. Buka langsung `index.html` di browser untuk melihat pratinjau.
2. Untuk mengintegrasikan ke website Anda, salin elemen `<div id="loading-screen">...</div>` ke dalam `<body>`, serta hubungkan `style.css` dan `script.js`.
3. Ubah nilai `const LOADING_DURATION = 3400;` pada `script.js` untuk menyesuaikan durasi loading (dalam milidetik).

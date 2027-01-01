# Tanker 45.000 DWT 3D

Viewer 3D interaktif kapal tanker 45.000 DWT, berjalan di browser dengan Three.js (WebGL 2).

## Menjalankan di GitHub Pages

1. Buka **Settings > Pages**.
2. Pada **Source** pilih **Deploy from a branch**, lalu branch `main` dan folder `/ (root)`.
3. Klik **Save**. Alamatnya: `https://securitypis.github.io/kapaltanker/`.

## Menjalankan di komputer sendiri

Halaman ini perlu server web, jadi `index.html` tidak bisa dibuka langsung dengan klik dua kali.

    python -m http.server 8000

Lalu buka `http://localhost:8000`.

## Isi

- `index.html`: halaman dan kontrol
- `tanker.json`: model kapal (GLB terkompresi, base64)
- `js/main.js`: adegan, kamera, mode tampilan, path tracing
- `js/materials.js`: tekstur prosedural dan subsurface scattering
- `js/sky.js`: langit HDR 24 jam, awan volumetrik, bulan purnama, dan bintang
- `js/water.js`: laut, flow map, buih, refleksi, percikan
- `js/post.js`: ambient occlusion, cahaya volumetrik, tone mapping, dan gradasi warna film
- `js/fauna.js`: lumba-lumba, paus biru, ikan terbang, dan burung laut
- `jetty.json`: model jetty dan daratan (GLB terkompresi, base64)
- `js/jetty.js`: urutan sandar (tombol Spasi), tali tambat, dan lengan bongkar muat

Three.js, three-mesh-bvh, dan three-gpu-pathtracer dimuat dari jsDelivr, jadi perlu koneksi internet.
- `js/flora.js`: pohon prosedural (instancing dan LOD) serta bilah rumput
- `js/shore.js`: area bebas tanaman dan garis pantai, dibuat dari model jetty
- `sts.json`: kapal induk 245 m, tugboat ASD 32 m, dan fender Yokohama (GLB terkompresi, base64)
- `js/sts.js`: urutan ship-to-ship transfer enam tahap sesuai panduan manuver tug (tombol Shift)
- `js/stsdata.js`: titik tali tambat, selang, dan fender, dibuat dari model STS
- `js/music.js`: pemutar YouTube di kanan bawah; `LAGU` berisi playlist bawaan
- `js/name.js`, `js/namedata.js`: nama kapal di haluan, anjungan, dan buritan yang bisa diganti dari menu
- `js/lights.js`: lampu malam kapal, jetty, kilang, dan tug beserta pendarnya
- `js/paint.js`: warna lambung atas dan bawah yang bisa diganti dari menu

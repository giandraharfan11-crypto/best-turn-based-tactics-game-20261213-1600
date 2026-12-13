# Senja di Benteng Rawa

![make.fun](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)
![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/giandraharfan11-crypto/best-turn-based-tactics-game-20261213-1600/rank.svg)
![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/giandraharfan11-crypto/best-turn-based-tactics-game-20261213-1600/reward.svg)

Built for make.fun's [Make the best turn-based tactics game](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600) competition.

Permainan taktik bergiliran (turn-based tactics) orisinal berlatar rawa bakau saat senja.
Pimpin regu 5 pahlawan — Penombak, Pemanah, Tabib, Kavaleri, dan Dukun Api — melewati
3 peta melawan perampok rawa, hingga menjatuhkan Panglima Rawa di bentengnya.

Untuk mulai cepat, buka `game/index.html` langsung di peramban desktop — tidak perlu
memasang apa pun dan tidak perlu peladen. Permainan berjalan sepenuhnya luring
(offline) dari berkas statis di `game/`;
tidak ada permintaan jaringan, tidak ada pustaka eksternal, semua gambar digambar dengan
Canvas 2D dan semua suara disintesis dengan WebAudio.

## Cara bermain

- Setiap unit bertindak mengikuti **urutan giliran** berdasarkan kecepatan, ditampilkan
  sebagai deretan potret + HP di panel kanan.
- Pada giliran pahlawan: klik petak **biru** untuk bergerak (biaya gerak dipengaruhi
  medan: hutan dan bukit 2, rawa 3, sungai tidak bisa dilewati), lalu klik musuh
  **merah** untuk menyerang. Mengklik musuh di luar jarak akan menggerakkan unit ke
  posisi serang terbaik terlebih dahulu.
- Arahkan kursor ke musuh untuk melihat **ramalan kerusakan**: peluang kena, kerusakan,
  bonus kepungan (+15%), perlindungan medan (hutan 20%, bukit 15%, benteng 30%), dan
  serangan balasan musuh bila kamu berada dalam jaraknya.
- Tabib menyembuhkan sekutu; setiap pahlawan punya **jurus** dengan masa tunggu 3 ronde:
  Sapu Tombak, Hujan Panah (area 3×3), Berkah Senja, Serbuan Kuda, dan Ledak Rawa.
- Musuh dikendalikan AI yang memilih gerakan + serangan dengan nilai harapan terbaik,
  mengincar unit lemah dan Tabib, dan menghindari posisi terbuka.
- Kalahkan semua musuh di setiap peta; di antara peta pilih satu peningkatan regu
  (+HP, +serangan, atau +gerak). Kalah bila seluruh regu gugur. Layar akhir menampilkan
  statistik: peta, ronde, musuh dikalahkan, pahlawan gugur, kerusakan, dan penyembuhan.

## Kendali

- Tetikus: klik petak biru untuk bergerak, klik musuh merah untuk menyerang,
  arahkan kursor untuk melihat ramalan kerusakan, dan klik kanan membatalkan mode jurus.
- Papan ketik: panah/WASD menggerakkan kursor, Enter memilih petak atau sasaran,
  Spasi menunggu (mengakhiri giliran unit), J jurus, U urungkan gerakan,
  H bantuan, P/Esc jeda, M suara.

## Fitur

- Grid 12×9 dengan 7 jenis medan yang memengaruhi gerak dan perlindungan.
- 5 kelas pahlawan dan 5 jenis musuh dengan siluet, jarak, dan peran berbeda.
- Pencarian jalan (Dijkstra) dengan pratinjau jalur, serangan kritis, serangan balasan,
  kepungan, partikel, angka kerusakan melayang, dan guncangan layar.
- Kampanye 3 peta dengan kesulitan meningkat dan pilihan peningkatan antar-peta.
- Adegan tangkapan layar terbenih: `?shot=cover|battle|range|victory&seed=7`.

## Teknologi

- `game/` — HTML, CSS, dan modul ES JavaScript murni (config, random, world, render,
  input, audio, shots, main), tanpa langkah build.
- `main.ts` + `vendor/makefun-game.ts` — menyalin `game/` dan `screenshots/` ke keluaran
  dan menulis `dossier.json`. Jalankan lokal: `node serve.ts` lalu buka alamat lokalnya,
  atau `MAKEFUN_OUTPUT_DIR=out node main.ts`.

## Tangkapan layar

`screenshots/1-cover.jpg` (sampul pertempuran), `2-battle.jpg` (jangkauan gerak biru,
sasaran merah, ramalan serangan), `3-range.jpg` (mode jurus area di Peta 2), dan
`4-victory.jpg` (layar kemenangan dengan statistik) — semuanya render nyata dari kode
permainan pada adegan terbenih di atas, 1280×720.

## Lisensi

MIT — lihat `LICENSE`.

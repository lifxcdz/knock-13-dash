# KNOCK 13 — Web Admin Control

Panel admin web responsif + Vercel API + Firebase Realtime Database + Roblox server bridge.

## Fitur
- Firebase email/password login.
- Owner tunggal ditentukan oleh `OWNER_EMAIL`.
- Owner dapat menambahkan/mencabut admin (akun admin harus lebih dahulu dibuat di Firebase Authentication).
- Overview, daftar pemain, pengumuman, kick, ban, unban, title, dan audit log.
- Roblox mengambil antrean perintah melalui endpoint yang dilindungi secret.

## 1. Buat Firebase
1. Buat project Firebase.
2. Aktifkan Authentication > Sign-in method > Email/Password.
3. Buat akun Firebase Authentication untuk Owner menggunakan email yang akan dimasukkan ke `OWNER_EMAIL`.
4. Tambahkan aplikasi Web dan salin `apiKey`, `authDomain`, `projectId`, `appId` ke `public/app.js`.
5. Buat Realtime Database dan salin URL database.
6. Terapkan `database.rules.json` sebagai rules RTDB. Browser tidak mengakses RTDB langsung; API memakai Admin SDK.

## 2. Konfigurasi Vercel
1. Upload folder proyek ke GitHub dan import ke Vercel.
2. Tambahkan environment variables dari `.env.example` di Vercel Project Settings > Environment Variables.
3. `FIREBASE_SERVICE_ACCOUNT`: Firebase Console > Project settings > Service accounts > Generate new private key. Masukkan seluruh JSON satu baris sebagai nilai env. Jangan commit file key.
4. `FIREBASE_DATABASE_URL`: URL RTDB yang tepat dari Firebase.
5. `OWNER_EMAIL`: email akun Firebase Owner.
6. `ROBLOX_API_SECRET`: buat secret acak panjang (minimal 32 karakter).
7. Deploy ulang setelah mengisi environment variables.

Game target yang sudah diisi: PlaceId `126582659426068`, UniverseId `10795627514`, Owner Roblox UserId `11983459582`.

## 3. Siapkan Roblox Studio
1. Buka game KNOCK 13.
2. Game Settings > Security > aktifkan Allow HTTP Requests.
3. Pastikan game dipublikasikan dan DataStore/API ban dapat digunakan.
4. Buka `roblox/ServerScriptService/WebAdmin.server.lua`.
5. Ganti `API_BASE` dengan domain Vercel milikmu, tanpa slash di akhir.
6. Ganti `API_SECRET` dengan nilai `ROBLOX_API_SECRET` yang sama.
7. Tempatkan script sebagai Script di ServerScriptService.
8. Publish game dan uji di server live.

## 4. Menambah admin
1. Admin harus membuat akun email/password lewat Firebase Authentication (Firebase Console > Authentication > Users > Add user).
2. Login sebagai Owner di website.
3. Buka Admin access dan masukkan email yang sudah dibuat.
4. Admin tersebut dapat login dan mendapat akses admin biasa.

## 5. Batasan integrasi penting
- Endpoint poll dipanggil setiap 8 detik oleh setiap server game. Untuk skala besar, gunakan antrean per-server atau MessagingService dan batasi frekuensi polling.
- Command yang statusnya `pending` dapat terlihat oleh beberapa server. Script contoh menggunakan deduplikasi lokal, jadi perintah global announcement bisa terkirim satu kali per server; perintah moderasi/title juga akan diproses tiap server yang melihatnya. Untuk produksi multi-server, implementasikan claim/lease atomik per command sebelum menjalankan.
- Pengumuman contoh menulis Player Attribute dan publish MessagingService. Agar terlihat sebagai UI di game, sambungkan atribut/Message ke RemoteEvent dan ScreenGui yang sudah ada.
- Daftar pemain hanya berisi pemain yang sempat tersinkron dari server aktif.
- Title contoh adalah BillboardGui sederhana, bukan sistem title/partikel yang mungkin sudah ada di map. Sesuaikan `applyTitle` dengan sistem title KNOCK 13 yang sudah dipakai.
- Ban menggunakan Roblox `Players:BanAsync`/`UnbanAsync`; uji di pengalaman yang sudah dipublikasikan dan periksa API permissions.
- Jangan pernah memasukkan service-account JSON atau API secret ke file frontend, LocalScript, atau repositori publik.
- Endpoint bridge menggunakan shared secret. Untuk sistem produksi dengan beberapa server, tambahkan command claiming atomik, rate limits, expiry, dan audit hasil per server.

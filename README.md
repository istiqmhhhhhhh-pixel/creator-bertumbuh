# Creator Bertumbuh 2.0

Responsive web app untuk mengelola produksi konten dan bisnis content creator. HTML, CSS, JavaScript vanilla; tanpa integrasi AI.
Layout mobile digunakan pada layar hingga lebar laptop Full HD agar navigasi dan tampilan konsisten di semua halaman.

## Menjalankan
Jalankan proyek melalui server lokal, misalnya VS Code Live Server, dan buka `index.html` lewat `http://localhost:5500` atau domain HTTPS. Aplikasi memerlukan koneksi internet untuk memuat Firebase SDK; membuka file langsung (`file://`) tidak didukung.
Pengguna wajib masuk atau membuat akun sebelum membuka halaman aplikasi. Halaman Masuk/Daftar tersedia di `auth.html`. Email/password dan Google menggunakan Firebase Authentication.

## Deploy ke Cloudflare Pages
Proyek ini berupa situs statis tanpa proses build. Deploy melalui **Cloudflare Pages → Direct Upload** dengan mengunggah isi folder root proyek (termasuk folder `asset/` dan `fitur/`), tanpa `node_modules/` dan `.git/`. Push ke GitHub tidak memicu deploy otomatis; unggah ulang aset ke Pages setelah ada perubahan. Project Pages yang dibuat dengan Direct Upload tidak dapat diubah menjadi Git integration.

Setelah deploy pertama, tambahkan domain `*.pages.dev` atau custom domain aplikasi di Firebase Authentication → Settings → Authorized domains. Tetap batasi Firebase API key berdasarkan referrer dan API di Google Cloud Console.

## Konfigurasi Firebase
1. Buat aplikasi Web di Firebase Console dan simpan objek konfigurasi Web di `firebase-config.js`. Firebase Web API key adalah pengenal aplikasi publik; jangan menaruh service-account key atau private key di frontend.
2. Di **Authentication → Sign-in method**, aktifkan **Email/Password** dan **Google**.
3. Di **Authentication → Settings → Authorized domains**, pastikan `localhost` dan domain HTTPS tempat aplikasi di-host tercantum. Untuk pengujian di jaringan lokal atau domain lain, daftarkan hostname yang digunakan.
4. Host aplikasi melalui HTTPS untuk penggunaan publik. Batasi Firebase API key berdasarkan referrer dan API di Google Cloud Console.

Firebase Authentication mengelola akun dan sesi login. Data fitur disinkronkan ke Cloud Firestore per Firebase UID. Firebase Storage tidak digunakan; foto dan file tetap di IndexedDB pada perangkat ini agar tidak memerlukan paket Storage berbayar. Media lokal tidak ikut tersinkron ke perangkat lain.

### Mengaktifkan penyimpanan cloud
1. Pastikan **Cloud Firestore** sudah dibuat pada proyek `creatorbertumbuh`.
2. Salin isi `firestore.rules` ke **Firestore Database → Rules**, lalu klik **Publish**. Alternatifnya, deploy dengan Firebase CLI: jalankan `firebase login`, kemudian `firebase deploy --only firestore:rules`.
3. Muat ulang aplikasi dalam keadaan online. Pada login pertama, data workspace lokal per UID, metadata profil, serta draft lama diimpor secara idempotent. Status migrasi hanya ditandai selesai setelah dokumen dapat dibaca kembali dari server. Sumber lokal tidak dihapus.
4. Jika aplikasi sedang offline atau aturan belum diterbitkan, perubahan yang menunggu sinkronisasi disimpan di antrean IndexedDB. Sambungkan kembali ke internet setelah aturan aktif; antrean akan dikirim otomatis. Data lokal lama tetap dipertahankan sebagai cadangan.

Data Firestore memakai koleksi per fitur di `users/{uid}/{feature}/{documentId}`. Daftar panjang dimuat dengan halaman 100 dokumen; aplikasi tidak memasang listener realtime berulang. Data gambar berbasis Base64 tidak dikirim ke Firestore: gambar disimpan di IndexedDB perangkat dan dokumen cloud hanya menyimpan penanda aset lokal.

## Membuka di HP
Tampilan menyesuaikan layar ponsel. Untuk membukanya dari HP:
1. Sambungkan komputer dan HP ke Wi-Fi yang sama.
2. Atur VS Code Live Server agar menerima koneksi jaringan lokal dengan `"liveServer.settings.host": "0.0.0.0"` (port default `5500`).
3. Jalankan Live Server, lalu cari alamat IPv4 komputer dengan perintah `ipconfig`.
4. Buka `http://<alamat-ip-komputer>:5500` dari browser HP, misalnya `http://192.168.1.10:5500`.

Jika tidak dapat tersambung, izinkan server melewati firewall jaringan privat dan tambahkan hostname yang digunakan ke Authorized domains Firebase. Setelah aturan Firestore diterbitkan dan migrasi pertama selesai, data fitur akun tersedia lintas perangkat.

## Menu
1. Dashboard — aksi cepat membuat konten, progres target harian/bulanan, checklist ringkas, jadwal terdekat, serta ringkasan iklan dan kerja sama.
2. Buat Konten — pilih format, susun hook, isi, naskah, caption, CTA, dan referensi.
3. Catatan Ide — catat ide spontan untuk dikembangkan menjadi naskah.
4. Kalender Konten — tampilkan jadwal dalam Kalender, List, atau Board; navigasikan bulan, lihat status/platform tiap publikasi, dan akses target bulanan serta ide cepat.
5. Bank Konten — satu kartu untuk tiap naskah, dengan progres Draft → Dijadwalkan → Edit → Posting. Buka naskah untuk menyalin tiap detail dan gunakan satu ceklis progres; kategori otomatis mengikuti tahap konten.
6. Template Studio — gunakan struktur carousel, reels, story, caption edukatif, storytelling, dan soft selling di alur Buat Konten.
7. Research & Competitor — cari catatan topik/kata kunci dan inspirasi per niche, simpan pengamatan akun kompetitor secara manual, analisis konten/format/topik yang diamati, lalu teruskan ide rekomendasi ke Buat Konten. Tidak mengambil metrik akun atau tren secara otomatis.
8. Brand Assets — profil brand, palet warna, font, link Canva.
9. Reminder & Activity — pengingat internal dan checklist.
10. Ads Budgeting — ringkasan budget iklan, campaign, klik, dan konversi; kelola status serta progres pengeluaran campaign dan catat biaya per hari untuk grafik dan riwayat.
11. Collaboration — catat kerja sama dalam enam bagian: informasi brand, detail kerja sama, platform/konten, scope/brief, dokumen tambahan, dan status/catatan; buka detail dan checklist progres, buat invoice terkait, sinkronkan pembayaran, serta preview atau cetak invoice sebagai PDF.
12. Rate Card — profil kreator, data audiens, harga layanan, preview media kit, dan PDF.
13. Creator Academy — halaman sambutan dengan enam kategori pembelajaran; materi 1–6 mempertahankan teks sumber lengkap dan menampilkan tiap topik utuh dalam satu halaman.
14. Target Creator — atur target posting, pertumbuhan followers dan reach, serta monetisasi; simpan update berkala dan lihat analisisnya per bulan.
15. Rate Card Price Calculator — hitung kisaran harga layanan dari data followers, views, dan engagement; atur harga manual, simpan ke Rate Card, dan lihat analisis serta referensi tier followers.
16. Akun — ubah profil kreator yang terhubung ke Rate Card, lihat statistik aktivitas, atur preferensi notifikasi dan nama workspace, serta akses panduan.

## Halaman fitur
Setiap fitur memiliki halaman HTML sendiri di folder `fitur/`. Fitur menggunakan workspace cloud per UID; `index.html` tetap tersedia sebagai halaman awal dan pintasan lama seperti `?page=more` tetap diarahkan ke halaman fitur terkait.

## Penyimpanan dan batasan
Firebase Authentication menangani pendaftaran email/password, login email/password dan Google, persistensi sesi, serta logout. Login Google memakai popup. Keamanan data cloud ditegakkan oleh Firestore Rules, bukan hanya pembatasan halaman di frontend.

**Cakupan penyimpanan cloud:** Catatan Ide, Bank Konten, Kalender, dashboard, riset, pengingat, Ads Budgeting dan riwayat pengeluaran, Collaboration dan invoice, Rate Card, kalkulator, target kreator, profil/akun, serta draft editor.

**Penyimpanan lokal yang masih digunakan:** Foto profil, logo, foto/dokumen kerja sama, dan file konten berada di IndexedDB perangkat dan tidak tersedia lintas perangkat. Firestore hanya menyimpan metadata dan penanda aset lokal, bukan Base64/file. Workspace `localStorage` lama per UID dan draft lama hanya dibaca sebagai sumber migrasi/cadangan dan tidak dihapus otomatis. Metadata profil autentikasi tetap dicerminkan di `localStorage` untuk kompatibilitas login, dan juga dimigrasikan ke dokumen akun. IndexedDB cloud menyimpan cache Firestore, foto yang diproses, serta antrean sinkronisasi. State sesi/draft lama di `sessionStorage` hanya dibaca untuk migrasi. Firebase Authentication tetap mengelola sesi login di browser. PDF yang dibuat/diunduh dan tautan Rate Card adalah keluaran lokal/URL berbagi, bukan dokumen cloud.

Migrasi memerlukan login online dan Firestore Rules yang sudah terbit. Jika koneksi terputus, perubahan data tetap berada di antrean lokal dan sumber lama tidak dihapus. Pengujian lintas perangkat memerlukan login ke UID yang sama pada perangkat kedua; file media lokal memang tidak tersinkron. Pemulihan password tersedia melalui Firebase; verifikasi email dan penghapusan akun belum tersedia. Invoice Collaboration dapat dicetak atau disimpan sebagai PDF melalui dialog print browser; Rate Card mengunduh PDF langsung ke perangkat. Reminder hanya tampil di aplikasi, belum push notification.

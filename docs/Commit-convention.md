# Panduan Commit Message (Conventional Commits)

Repo ini menggunakan standar **Conventional Commits** agar `release-please` dapat menentukan
kenaikan versi (SemVer) dan menyusun `CHANGELOG.md` secara otomatis.

Untuk panduan lengkap alur branch `dev` ↔ `main`, Release PR, dan publikasi image Docker ke GHCR,
lihat [`RELEASE.md`](RELEASE.md).

Format dasar:

```
<type>(<scope opsional>)<! opsional>: <ringkasan singkat>
```

Contoh:

```
feat: tambah endpoint certificates
fix(auth): cegah refresh token dipakai ulang
feat!: ubah format respons GET /skills menjadi daftar datar
```

## Tipe commit & efek ke versi (`release-please`)

| Tipe | Kapan dipakai | Efek versi |
| --- | --- | --- |
| `feat` | Menambah fitur atau kemampuan baru | **minor** (`1.0.0` → `1.1.0`) |
| `fix` | Memperbaiki bug/error | **patch** (`1.0.0` → `1.0.1`) |
| `feat!` / `fix!` atau footer `BREAKING CHANGE:` | Perubahan yang memutus kompatibilitas API/kontrak | **major** (`1.0.0` → `2.0.0`) |
| `perf` | Peningkatan performa tanpa mengubah perilaku | — |
| `refactor` | Mengubah struktur/cara penulisan kode tanpa mengubah perilaku | — |
| `test` | Menambah/mengubah unit, route, contract, atau integration test | — |
| `docs` | Mengubah dokumentasi (README, komentar, OpenAPI naratif, panduan) | — |
| `build` | Perubahan proses build, Dockerfile, atau dependency | — |
| `ci` | Perubahan workflow GitHub Actions atau konfigurasi CI/CD | — |
| `chore` | Pekerjaan pendukung lain (tooling, config, migration, seeder) | — |
| `style` | Perubahan format/gaya kode saja (indentasi, titik koma) tanpa efek fungsional | — |

> Tipe selain `feat`/`fix` tidak memicu kenaikan versi otomatis kecuali disertai `!` atau footer
> `BREAKING CHANGE:`.

## Aturan penulisan ringkasan

- **Kata kerja perintah** (imperative), bukan lampau atau progresif:
  - Benar: `feat: tambah skill entity`
  - Salah: `feat: added skill entity` / `feat: menambahkan skill entity`
- **Huruf kecil** di awal ringkasan (kecuali nama proper seperti `Skill`, `MariaDB`, `MinIO`)
- **Tidak diakhiri titik**
- **Ringkas** — idealnya di bawah 72 karakter; cukup jelaskan **apa**, detail **kenapa/bagaimana**
  taruh di body
- **1 commit = 1 perubahan logis** — jangan gabung `feat` baru dengan `fix` yang tidak berhubungan
- **Scope** bersifat opsional (mis. `auth`, `skills`, `media`, `timeline`, `certificates`, `docker`)

## Contoh untuk project ini

```
feat: tambah entity User dan Skill
feat(skills): tambah endpoint upload logo skill
feat(auth): tambah strategi JWT dan refresh token cookie
feat(certificates): tambah CRUD sertifikat dan upload PDF
fix(media): perbaiki query isReferenced agar media terpakai tidak terhapus
fix(skills): gunakan urutan hapus DB dulu lalu file
refactor(db): pindah dari Prisma ke Sequelize untuk akses MariaDB
refactor: pusatkan error handling lewat onPreResponse
test(social-links): tambah skenario proteksi field platform saat update
docs: sinkronkan panduan deployment Docker dan Nginx
build(docker): tambah Dockerfile dan docker-compose untuk deploy API
ci: tambah workflow CI, release-please, dan publish image ke GHCR
chore(db): tambah seederStorage agar seeder tidak duplikat
style: rapikan format kode sesuai Prettier
```

## Body & footer (opsional)

Gunakan **body** jika ringkasan satu baris belum cukup menjelaskan **kenapa** perubahan dilakukan:

```
refactor(db): pindah dari Prisma ke Sequelize

Prisma Migrate butuh shadow database untuk deteksi drift, tetapi
CREATE DATABASE gagal di server MariaDB. Sequelize migration tidak
membutuhkan shadow database sehingga bisa berjalan langsung ke DB asli.
```

Gunakan **footer `BREAKING CHANGE:`** (atau tanda `!` setelah tipe/scope) untuk perubahan yang
memutus kompatibilitas klien:

```
feat(skills)!: ubah GET /skills menjadi daftar datar terurut sort_order

BREAKING CHANGE: respons GET /api/v1/skills dan field skills pada
GET /api/v1/portfolio tidak lagi dikelompokkan per kategori.
```

## Yang TIDAK perlu masuk commit message

- Detail proses debugging (percobaan yang gagal, dsb.) — cukup kesimpulan/hasil akhirnya
- Daftar nama file yang diubah (sudah tercatat otomatis oleh git)

# Panduan Alur Rilis & CI/CD

Dokumen ini menjelaskan alur kerja branch `dev` ↔ `main`, otomatisasi versi dengan
`release-please`, dan publikasi Docker image ke GitHub Container Registry (GHCR).

## Ringkasan Alur

```text
dev ──PR──▶ main (CI) ──▶ Release PR (release-please) ──Merge──▶ Tag vX.Y.Z + Release + GHCR
 ▲                                                                          │
 └──────────────────────── sinkronkan main ke dev ──────────────────────────┘
```

## Langkah Rilis Rutin

1. **Kerjakan perubahan di branch `dev`** (atau branch fitur yang dibuat dari `dev`).
   Gunakan format **Conventional Commits** (`feat:`, `fix:`, `feat!:`, dst. — lihat
   [`Commit-convention.md`](Commit-convention.md)) agar `release-please` dapat menentukan
   kenaikan versi SemVer dengan tepat.
2. **Buat Pull Request dari `dev` → `main`.**
   Workflow CI (`.github/workflows/ci.yml`) otomatis berjalan pada Node 26 (`.nvmrc`) untuk
   menjalankan `npm ci`, `npm run lint`, `npm run format:check`, dan `npm test`.
   Tunggu hingga seluruh pemeriksaan lulus (hijau).
3. **Merge PR ke `main`.**
   Workflow `.github/workflows/release-please.yml` otomatis berjalan dan membuka atau
   memperbarui **Release PR** (mis. `chore(main): release 1.1.0`). Perubahan akan terus
   ditumpuk di PR ini sampai kamu siap merilis.
   > Commit yang tidak bertipe `feat`, `fix`, atau `BREAKING CHANGE` (`!`) tidak memicu
   > pembuatan Release PR — ini perilaku normal.
4. **Review dan Merge Release PR di `main`.**
   Setelah kamu memeriksa versi & isi `CHANGELOG.md` lalu menekan **Merge**, GitHub Actions
   secara otomatis akan:
   - Membuat tag Git `vX.Y.Z` dan **GitHub Release**.
   - Memanggil `.github/workflows/docker-publish.yml` untuk membangun dan mem-push image
     `ghcr.io/arykurnia/portofolio-ary-api` dengan tag `X.Y.Z`, `X.Y`, `X`, serta `latest`
     (untuk rilis stabil / non-prerelease).
5. **Sinkronkan kembali `main` ke `dev` dan ambil tag terbaru.**
   Lakukan ini setiap selesai merge Release PR agar `dev` selalu selaras dengan versi dan
   `CHANGELOG.md` terbaru serta mencegah konflik pada PR berikutnya:

   ```bash
   git checkout dev
   git pull origin main
   git push origin dev
   git fetch --tags
   ```

## File yang Dikelola Otomatis oleh `release-please`

Jangan mengubah angka versi di file-file berikut secara manual agar tetap sinkron dengan
manifest `release-please`:

- `package.json`
- `package-lock.json`
- `docs/openapi.yaml` (baris dengan penanda `# x-release-please-version`)
- `CHANGELOG.md`
- `.release-please-manifest.json`

## Prerelease & Rebuild Docker Manual

- **Prerelease:** Tag yang mengandung `-` (mis. `v1.1.0-rc.1`) atau ditandai sebagai
  *prerelease* di GitHub tidak akan menimpa tag `:latest` di GHCR.
- **Rebuild / push ulang manual:** Jika perlu membangun ulang image untuk tag tertentu, buka
  tab **Actions → Publish Docker Image → Run workflow** (`workflow_dispatch`), lalu isi input
  `tag` (mis. `v1.0.0`).

## Pengaturan GitHub & Catatan Operasional

- **Izin Pull Request untuk Actions (wajib):** Di **Settings → Actions → General → Workflow
  permissions**, centang **Allow GitHub Actions to create and approve pull requests**.
- **Branch Protection di `main`:** Jika kamu mengaktifkan *Require status checks*, Release PR
  yang dibuat dengan `GITHUB_TOKEN` bawaan tidak otomatis memicu `ci.yml` (aturan anti-loop
  GitHub). Untuk repo solo, biarkan admin dapat melakukan *bypass* pada Release PR, atau gunakan
  Fine-grained PAT khusus untuk `release-please`.
- **Visibilitas Package GHCR:** Saat image pertama kali ter-push, visibilitas package baru
  umumnya **Private**.
  - Ubah ke **Public** (**Packages → `portofolio-ary-api` → Package settings**) jika ingin
    `docker pull` di server homelab tanpa login (aman karena image tidak mengandung `.env` atau
    rahasia).
  - Biarkan **Private** jika tidak ingin publik; cukup jalankan `docker login ghcr.io` sekali
    di server homelab menggunakan PAT berizin `read:packages`.
- **Arsitektur ARM:** Default build di `.github/workflows/docker-publish.yml` adalah
  `linux/amd64`. Tambahkan `linux/arm64` pada `platforms:` bila server homelab memakai ARM.

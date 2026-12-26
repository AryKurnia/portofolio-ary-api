# Changelog

## [2.0.1](https://github.com/AryKurnia/portofolio-ary-api/compare/v2.0.0...v2.0.1) (2026-12-26)


### Bug Fixes

* **timeline:** prioritaskan sort_order manual saat mengurutkan posisi organisasi ([565535b](https://github.com/AryKurnia/portofolio-ary-api/commit/565535b94db55261690fd1a2dfca16226955c258))
* **timeline:** prioritaskan sort_order manual saat mengurutkan posisi… ([3d3124f](https://github.com/AryKurnia/portofolio-ary-api/commit/3d3124f5ce4ae29fa739fbb182ebdf55e6690e56))

## [2.0.0](https://github.com/AryKurnia/portofolio-ary-api/compare/v1.0.0...v2.0.0) (2026-12-26)


### ⚠ BREAKING CHANGES

* **skills:** GET /api/v1/skills dan field skills pada GET /api/v1/portfolio kini mengembalikan daftar datar { id, name, logo } urut sort_order (tidak lagi dikelompokkan per kategori). PATCH /api/v1/admin/skills/reorder kini menerima { ids } global tanpa category_id, dan nama skill wajib unik secara global.

### Features

* **analytics:** tambah analitik pengunjung cookieless dan endpoint dashboard admin ([9644070](https://github.com/AryKurnia/portofolio-ary-api/commit/964407008e49af59e2c691981ab4c730296f0850))
* **profile:** tambah field role_badge dan location pada profil ([2e59af4](https://github.com/AryKurnia/portofolio-ary-api/commit/2e59af4b898fbad2b056a1a4f1896dabaabac135))
* **projects:** tambah galeri, detail project, tech_stack kustom, dan sinkronisasi repo GitHub ([bd974fa](https://github.com/AryKurnia/portofolio-ary-api/commit/bd974faf144ddcfbe013ef1e84c7ee71311eb886))
* **skills:** ratakan daftar skills publik dan buat label/logo opsional ([dbbd11c](https://github.com/AryKurnia/portofolio-ary-api/commit/dbbd11c0ede1aa2af0e6a83c42f8ab1864735506))

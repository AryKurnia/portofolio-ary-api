class VisitorHasher {
  /**
   * Menghasilkan hash pengunjung anonim harian (tidak menyimpan IP/UA mentah).
   * → string hex 32 karakter
   */
  hash(_input) {
    throw new Error(`${this.constructor.name}.hash belum diimplementasikan`);
  }
}

module.exports = VisitorHasher;

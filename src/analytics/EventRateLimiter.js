class EventRateLimiter {
  /**
   * Memeriksa dan mencatat kuota event untuk sebuah kunci anonim.
   * → true bila diizinkan, false bila melebihi batas.
   */
  consume(_key) {
    throw new Error(`${this.constructor.name}.consume belum diimplementasikan`);
  }
}

module.exports = EventRateLimiter;

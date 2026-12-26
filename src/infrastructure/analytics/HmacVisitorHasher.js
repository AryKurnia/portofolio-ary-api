const crypto = require('node:crypto');
const VisitorHasher = require('../../analytics/VisitorHasher');

class HmacVisitorHasher extends VisitorHasher {
  constructor(salt) {
    super();
    this._salt = salt;
  }

  // Salt berotasi per tanggal UTC sehingga pengunjung unik hanya berlaku satu hari tanpa cookie.
  hash({ ip = '', userAgent = '', date }) {
    return crypto
      .createHmac('sha256', `${this._salt}:${date}`)
      .update(`${ip}\0${userAgent}`)
      .digest('hex')
      .slice(0, 32);
  }
}

module.exports = HmacVisitorHasher;

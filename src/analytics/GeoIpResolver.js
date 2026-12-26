class GeoIpResolver {
  /**
   * Meresolusi kode negara ISO 3166-1 alpha-2 (mis. "ID") dari header CDN atau fallback IP.
   * → string | null
   */
  resolve(_input) {
    throw new Error(`${this.constructor.name}.resolve belum diimplementasikan`);
  }
}

module.exports = GeoIpResolver;

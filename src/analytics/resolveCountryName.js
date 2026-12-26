const regionNames = new Intl.DisplayNames(['en'], { type: 'region' });

const resolveCountryName = (code) => {
  if (!code) return 'Unknown';
  try {
    return regionNames.of(code) || code;
  } catch {
    return code;
  }
};

module.exports = resolveCountryName;

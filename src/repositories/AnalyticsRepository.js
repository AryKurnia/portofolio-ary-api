const Repository = require('./Repository');

class AnalyticsRepository extends Repository {
  async record(event) {
    this._notImplemented('record');
  }

  async getKpiCounts(range) {
    this._notImplemented('getKpiCounts');
  }

  async getSummary(range) {
    this._notImplemented('getSummary');
  }
}

module.exports = AnalyticsRepository;

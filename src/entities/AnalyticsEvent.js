const Entity = require('./Entity');

const TYPES = [
  'page_view',
  'project_visit',
  'project_source',
  'project_archive',
  'contact_email',
  'contact_social',
];
const DEVICES = ['desktop', 'mobile', 'tablet'];
const RANGES = ['7d', '30d', '90d', 'all'];

class AnalyticsEvent extends Entity {
  constructor({
    eventDate,
    visitorHash,
    type,
    path,
    projectId = null,
    target = null,
    referrerHost = null,
    device = 'desktop',
    browser = 'Other',
    countryCode = null,
    ...attrs
  } = {}) {
    super(attrs);
    this.eventDate = eventDate;
    this.visitorHash = visitorHash;
    this.type = type;
    this.path = path;
    this.projectId = projectId;
    this.target = target;
    this.referrerHost = referrerHost;
    this.device = device;
    this.browser = browser;
    this.countryCode = countryCode;
  }
}

AnalyticsEvent.TYPES = TYPES;
AnalyticsEvent.DEVICES = DEVICES;
AnalyticsEvent.RANGES = RANGES;

module.exports = AnalyticsEvent;

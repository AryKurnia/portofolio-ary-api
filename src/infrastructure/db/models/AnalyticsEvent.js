const { DataTypes } = require('sequelize');
const sequelize = require('../sequelizeClient');

const AnalyticsEventModel = sequelize.define(
  'AnalyticsEvent',
  {
    id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
    eventDate: { type: DataTypes.DATEONLY, allowNull: false },
    visitorHash: { type: DataTypes.CHAR(32), allowNull: false },
    type: {
      type: DataTypes.ENUM(
        'page_view',
        'project_visit',
        'project_source',
        'project_archive',
        'contact_email',
        'contact_social'
      ),
      allowNull: false,
    },
    path: { type: DataTypes.STRING(200), allowNull: false },
    projectId: { type: DataTypes.INTEGER, allowNull: true },
    target: { type: DataTypes.STRING(60), allowNull: true },
    referrerHost: { type: DataTypes.STRING(255), allowNull: true },
    device: { type: DataTypes.ENUM('desktop', 'mobile', 'tablet'), allowNull: false },
    browser: { type: DataTypes.STRING(40), allowNull: false },
    countryCode: { type: DataTypes.CHAR(2), allowNull: true },
  },
  { tableName: 'analytics_events', underscored: true, updatedAt: false }
);

module.exports = AnalyticsEventModel;

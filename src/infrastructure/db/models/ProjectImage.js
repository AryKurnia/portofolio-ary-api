const { DataTypes } = require('sequelize');
const sequelize = require('../sequelizeClient');
const MediaModel = require('./Media');

const ProjectImageModel = sequelize.define(
  'ProjectImage',
  {
    projectId: { type: DataTypes.INTEGER, primaryKey: true },
    mediaId: { type: DataTypes.INTEGER, primaryKey: true },
    sortOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  },
  { tableName: 'project_images', underscored: true, timestamps: false }
);

ProjectImageModel.belongsTo(MediaModel, { as: 'media', foreignKey: 'mediaId' });

module.exports = ProjectImageModel;

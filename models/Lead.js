const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Lead = sequelize.define('Lead', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  name: {
    type: DataTypes.STRING(255),
    allowNull: false,
    validate: {
      notEmpty: true,
      len: [2, 255]
    }
  },
  contact: {
    type: DataTypes.STRING(20),
    allowNull: false,
    validate: {
      notEmpty: true,
      is: /^[\+]?[1-9][\d]{0,15}$/
    }
  },
  email: {
    type: DataTypes.STRING(255),
    allowNull: false,
    unique: false,
    validate: {
      isEmail: true,
      notEmpty: true
    }
  },
  source: {
    type: DataTypes.ENUM('Website', 'Meta', 'Google'),
    allowNull: false,
    defaultValue: 'Website'
  },
  campaign: {
    type: DataTypes.STRING(255),
    allowNull: true
  },
  service: {
    type: DataTypes.STRING(255),
    allowNull: true
  },
  status: {
    type: DataTypes.ENUM('New', 'Contacted', 'Qualified', 'Converted', 'Lost'),
    defaultValue: 'New'
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  external_id: {
    type: DataTypes.STRING(255),
    allowNull: true,
    comment: 'External ID from source platform (Meta, Google, etc.)'
  },
  metadata: {
    type: DataTypes.JSON,
    allowNull: true,
    comment: 'Additional data from source platform'
  }
}, {
  tableName: 'leads',
  indexes: [
    {
      fields: ['email']
    },
    {
      fields: ['source']
    },
    {
      fields: ['status']
    },
    {
      fields: ['created_at']
    }
  ]
});

module.exports = Lead;

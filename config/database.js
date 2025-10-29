const { Sequelize } = require('sequelize');
require('dotenv').config();

const sequelize = new Sequelize(
  process.env.DB_NAME || 'lead_management',
  process.env.DB_USER || 'root',
  process.env.DB_PASSWORD || '',
  {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    dialect: 'mysql',
    logging: process.env.NODE_ENV === 'development' ? console.log : false,
    pool: {
      max: 10,
      min: 0,
      acquire: 30000,
      idle: 10000
    },
    define: {
      timestamps: true,
      underscored: true,
      freezeTableName: true
    }
  }
);

// Test database connection
const testConnection = async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ Database connection established successfully.');
  } catch (error) {
    console.error('❌ Unable to connect to the database:', error.message);
    process.exit(1);
  }
};

// Sync database schema (create tables if missing)
const syncDatabase = async () => {
  try {
    const shouldAlter = (process.env.NODE_ENV === 'development');
    await sequelize.sync({ alter: shouldAlter });
    console.log('🗄️  Database schema synchronized');

    // Ensure email is NOT unique (allow multiple leads with same email)
    try {
      const [indexes] = await sequelize.query("SHOW INDEX FROM leads WHERE Column_name='email'");
      const uniqueIndexes = indexes.filter((idx) => idx.Non_unique === 0);
      for (const idx of uniqueIndexes) {
        const indexName = idx.Key_name;
        try {
          await sequelize.query(`ALTER TABLE leads DROP INDEX \`${indexName}\``);
          console.log(`🛠️  Dropped unique index on leads.email: ${indexName}`);
        } catch (e) {
          console.warn('Could not drop unique index', indexName, e.message);
        }
      }
    } catch (e) {
      console.warn('Index inspection failed:', e.message);
    }
  } catch (error) {
    console.error('❌ Failed to sync database schema:', error.message);
    throw error;
  }
};

module.exports = { sequelize, testConnection, syncDatabase };

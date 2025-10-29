const cron = require('node-cron');
const metaService = require('./metaService');
const googleAdsService = require('./googleAdsService');

class CronService {
  constructor() {
    this.jobs = [];
    this.isRunning = false;
  }

  /**
   * Start all cron jobs
   */
  startCronJobs(io) {
    if (this.isRunning) {
      console.log('⚠️ Cron jobs already running');
      return;
    }

    this.io = io;
    this.isRunning = true;

    // Lead fetching job - runs every 5 minutes
    const leadFetchingJob = cron.schedule('*/5 * * * *', async () => {
      console.log('🔄 Running scheduled lead fetch...');
      await this.fetchAllLeads();
    }, {
      scheduled: false,
      timezone: 'UTC'
    });

    // Daily stats job - runs at 9 AM every day
    const dailyStatsJob = cron.schedule('0 9 * * *', async () => {
      console.log('📊 Running daily stats job...');
      await this.generateDailyStats();
    }, {
      scheduled: false,
      timezone: 'UTC'
    });

    // Health check job - runs every hour
    const healthCheckJob = cron.schedule('0 * * * *', async () => {
      console.log('🏥 Running health check...');
      await this.performHealthCheck();
    }, {
      scheduled: false,
      timezone: 'UTC'
    });

    // Start all jobs
    leadFetchingJob.start();
    dailyStatsJob.start();
    healthCheckJob.start();

    this.jobs = [
      { name: 'lead-fetching', job: leadFetchingJob, interval: '*/5 * * * *' },
      { name: 'daily-stats', job: dailyStatsJob, interval: '0 9 * * *' },
      { name: 'health-check', job: healthCheckJob, interval: '0 * * * *' }
    ];

    console.log('✅ Cron jobs started successfully');
    console.log('📅 Lead fetching: Every 5 minutes');
    console.log('📊 Daily stats: 9 AM daily');
    console.log('🏥 Health check: Every hour');
  }

  /**
   * Stop all cron jobs
   */
  stopCronJobs() {
    this.jobs.forEach(({ name, job }) => {
      job.stop();
      console.log(`⏹️ Stopped cron job: ${name}`);
    });
    this.isRunning = false;
    console.log('🛑 All cron jobs stopped');
  }

  /**
   * Fetch leads from all sources
   */
  async fetchAllLeads() {
    try {
      const results = [];
      let totalNewLeads = 0;

      // Fetch from Meta
      try {
        const metaResult = await metaService.fetchLeads();
        results.push({ source: 'Meta', ...metaResult });
        if (metaResult.success) {
          totalNewLeads += metaResult.newLeads || 0;
        }
      } catch (error) {
        console.error('Meta fetch error:', error.message);
        results.push({ source: 'Meta', success: false, error: error.message });
      }

      // Fetch from Google Ads
      try {
        const googleResult = await googleAdsService.fetchLeads();
        results.push({ source: 'Google Ads', ...googleResult });
        if (googleResult.success) {
          totalNewLeads += googleResult.newLeads || 0;
        }
      } catch (error) {
        console.error('Google Ads fetch error:', error.message);
        results.push({ source: 'Google Ads', success: false, error: error.message });
      }

      // Send real-time update if there are new leads
      if (totalNewLeads > 0 && this.io) {
        this.io.to('dashboard').emit('leads-synced', {
          type: 'LEADS_SYNCED',
          data: {
            totalNewLeads,
            results,
            timestamp: new Date().toISOString()
          }
        });
      }

      console.log(`🔄 Lead sync completed. ${totalNewLeads} new leads from all sources.`);
      return { success: true, totalNewLeads, results };
    } catch (error) {
      console.error('❌ Error in fetchAllLeads:', error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * Generate daily statistics
   */
  async generateDailyStats() {
    try {
      const Lead = require('../models/Lead');
      const { Op } = require('sequelize');

      const today = new Date();
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);

      // Get yesterday's stats
      const yesterdayLeads = await Lead.count({
        where: {
          created_at: {
            [Op.gte]: yesterday,
            [Op.lt]: today
          }
        }
      });

      const leadsBySource = await Lead.findAll({
        attributes: [
          'source',
          [Lead.sequelize.fn('COUNT', Lead.sequelize.col('id')), 'count']
        ],
        where: {
          created_at: {
            [Op.gte]: yesterday,
            [Op.lt]: today
          }
        },
        group: ['source']
      });

      const stats = {
        date: yesterday.toISOString().split('T')[0],
        totalLeads: yesterdayLeads,
        leadsBySource: leadsBySource.reduce((acc, item) => {
          acc[item.source] = parseInt(item.dataValues.count);
          return acc;
        }, {})
      };

      // Send stats update to dashboard
      if (this.io) {
        this.io.to('dashboard').emit('daily-stats', {
          type: 'DAILY_STATS',
          data: stats
        });
      }

      console.log('📊 Daily stats generated:', stats);
      return { success: true, stats };
    } catch (error) {
      console.error('❌ Error generating daily stats:', error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * Perform health check
   */
  async performHealthCheck() {
    try {
      const healthStatus = {
        timestamp: new Date().toISOString(),
        services: {}
      };

      // Check Meta API
      try {
        const metaTest = await metaService.testConnection();
        healthStatus.services.meta = {
          status: metaTest.success ? 'healthy' : 'unhealthy',
          error: metaTest.error || null
        };
      } catch (error) {
        healthStatus.services.meta = {
          status: 'unhealthy',
          error: error.message
        };
      }

      // Check Google Ads API
      try {
        const googleTest = await googleAdsService.testConnection();
        healthStatus.services.googleAds = {
          status: googleTest.success ? 'healthy' : 'unhealthy',
          error: googleTest.error || null
        };
      } catch (error) {
        healthStatus.services.googleAds = {
          status: 'unhealthy',
          error: error.message
        };
      }

      // Check database
      try {
        const { testConnection } = require('../config/database');
        await testConnection();
        healthStatus.services.database = {
          status: 'healthy',
          error: null
        };
      } catch (error) {
        healthStatus.services.database = {
          status: 'unhealthy',
          error: error.message
        };
      }

      // Send health status to dashboard
      if (this.io) {
        this.io.to('dashboard').emit('health-check', {
          type: 'HEALTH_CHECK',
          data: healthStatus
        });
      }

      console.log('🏥 Health check completed:', healthStatus);
      return { success: true, healthStatus };
    } catch (error) {
      console.error('❌ Error in health check:', error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get cron job status
   */
  getJobStatus() {
    return {
      isRunning: this.isRunning,
      jobs: this.jobs.map(({ name, interval }) => ({
        name,
        interval,
        status: 'running'
      }))
    };
  }

  /**
   * Manually trigger lead fetch
   */
  async triggerLeadFetch() {
    console.log('🔄 Manually triggering lead fetch...');
    return await this.fetchAllLeads();
  }

  /**
   * Manually trigger health check
   */
  async triggerHealthCheck() {
    console.log('🏥 Manually triggering health check...');
    return await this.performHealthCheck();
  }
}

module.exports = new CronService();

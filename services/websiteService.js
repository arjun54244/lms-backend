const Lead = require('../models/Lead');
const notificationService = require('./notificationService');

class WebsiteService {
  constructor() {
    this.name = 'Website';
  }

  /**
   * Process lead from website form submission
   */
  async processLead(leadData) {
    try {
      const { name, email, contact, campaign, service, notes, metadata } = leadData;

      // Validate required fields
      if (!name || !email || !contact) {
        throw new Error('Missing required fields: name, email, contact');
      }

      // Check if lead already exists
      const existingLead = await Lead.findOne({
        where: { email: email }
      });

      if (existingLead) {
        return {
          success: false,
          message: 'Lead with this email already exists',
          data: existingLead
        };
      }

      // Create new lead
      const lead = await Lead.create({
        name,
        email,
        contact,
        source: this.name,
        campaign: campaign || null,
        service: service || null,
        notes: notes || null,
        metadata: metadata || null,
        status: 'New'
      });

      // Send notification
      try {
        await notificationService.sendLeadNotification(lead);
      } catch (notificationError) {
        console.error('Notification error:', notificationError);
      }

      return {
        success: true,
        message: 'Lead created successfully',
        data: lead
      };
    } catch (error) {
      console.error('Website service error:', error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Process bulk leads from website
   */
  async processBulkLeads(leadsData) {
    try {
      const results = [];
      const errors = [];

      for (const leadData of leadsData) {
        const result = await this.processLead(leadData);
        if (result.success) {
          results.push(result.data);
        } else {
          errors.push({
            data: leadData,
            error: result.message || result.error
          });
        }
      }

      return {
        success: true,
        processed: results.length,
        errors: errors.length,
        results,
        errors
      };
    } catch (error) {
      console.error('Bulk processing error:', error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Validate lead data
   */
  validateLeadData(leadData) {
    const errors = [];

    if (!leadData.name || leadData.name.trim().length < 2) {
      errors.push('Name is required and must be at least 2 characters');
    }

    if (!leadData.email || !this.isValidEmail(leadData.email)) {
      errors.push('Valid email is required');
    }

    if (!leadData.contact || !this.isValidPhone(leadData.contact)) {
      errors.push('Valid contact number is required');
    }

    if (leadData.campaign && leadData.campaign.length > 255) {
      errors.push('Campaign name must be less than 255 characters');
    }

    if (leadData.service && leadData.service.length > 255) {
      errors.push('Service name must be less than 255 characters');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Validate email format
   */
  isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  /**
   * Validate phone number format
   */
  isValidPhone(phone) {
    const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
    return phoneRegex.test(phone.replace(/\s/g, ''));
  }

  /**
   * Get lead statistics for website
   */
  async getWebsiteStats(startDate, endDate) {
    try {
      const whereClause = {
        source: this.name
      };

      if (startDate || endDate) {
        whereClause.created_at = {};
        if (startDate) {
          whereClause.created_at[Op.gte] = new Date(startDate);
        }
        if (endDate) {
          whereClause.created_at[Op.lte] = new Date(endDate);
        }
      }

      const totalLeads = await Lead.count({ where: whereClause });
      
      const leadsByStatus = await Lead.findAll({
        attributes: [
          'status',
          [Lead.sequelize.fn('COUNT', Lead.sequelize.col('id')), 'count']
        ],
        where: whereClause,
        group: ['status']
      });

      const leadsByCampaign = await Lead.findAll({
        attributes: [
          'campaign',
          [Lead.sequelize.fn('COUNT', Lead.sequelize.col('id')), 'count']
        ],
        where: {
          ...whereClause,
          campaign: { [Lead.sequelize.Op.ne]: null }
        },
        group: ['campaign']
      });

      return {
        success: true,
        data: {
          totalLeads,
          leadsByStatus: leadsByStatus.reduce((acc, item) => {
            acc[item.status] = parseInt(item.dataValues.count);
            return acc;
          }, {}),
          leadsByCampaign: leadsByCampaign.reduce((acc, item) => {
            acc[item.campaign] = parseInt(item.dataValues.count);
            return acc;
          }, {})
        }
      };
    } catch (error) {
      console.error('Error getting website stats:', error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }
}

module.exports = new WebsiteService();

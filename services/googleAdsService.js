const axios = require('axios');
const Lead = require('../models/Lead');
const notificationService = require('./notificationService');

class GoogleAdsService {
  constructor() {
    this.developerToken = process.env.GOOGLE_ADS_DEVELOPER_TOKEN;
    this.clientId = process.env.GOOGLE_ADS_CLIENT_ID;
    this.clientSecret = process.env.GOOGLE_ADS_CLIENT_SECRET;
    this.refreshToken = process.env.GOOGLE_ADS_REFRESH_TOKEN;
    this.customerId = process.env.GOOGLE_ADS_CUSTOMER_ID;
    this.baseUrl = 'https://googleads.googleapis.com/v14';
    this.accessToken = null;
  }

  /**
   * Get access token using refresh token
   */
  async getAccessToken() {
    try {
      if (this.accessToken) {
        return this.accessToken;
      }

      const response = await axios.post('https://oauth2.googleapis.com/token', {
        client_id: this.clientId,
        client_secret: this.clientSecret,
        refresh_token: this.refreshToken,
        grant_type: 'refresh_token'
      });

      this.accessToken = response.data.access_token;
      return this.accessToken;
    } catch (error) {
      console.error('Error getting Google Ads access token:', error.message);
      throw error;
    }
  }

  /**
   * Fetch leads from Google Ads
   */
  async fetchLeads() {
    try {
      if (!this.developerToken || !this.customerId) {
        throw new Error('Google Ads API credentials not configured');
      }

      console.log('🔍 Fetching leads from Google Ads...');
      
      const accessToken = await this.getAccessToken();
      let totalNewLeads = 0;

      // Get conversion actions (lead forms)
      const conversionActions = await this.getConversionActions(accessToken);
      
      for (const action of conversionActions) {
        const newLeads = await this.fetchLeadsFromConversionAction(action, accessToken);
        totalNewLeads += newLeads;
      }

      console.log(`✅ Google Ads sync completed. ${totalNewLeads} new leads processed.`);
      return { success: true, newLeads: totalNewLeads };
    } catch (error) {
      console.error('❌ Google Ads service error:', error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get conversion actions (lead forms)
   */
  async getConversionActions(accessToken) {
    try {
      const response = await axios.post(
        `${this.baseUrl}/customers/${this.customerId}/conversionActions:search`,
        {
          query: `
            SELECT 
              conversion_action.id,
              conversion_action.name,
              conversion_action.type,
              conversion_action.status
            FROM conversion_action
            WHERE conversion_action.type = 'LEAD'
            AND conversion_action.status = 'ENABLED'
          `
        },
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'developer-token': this.developerToken,
            'Content-Type': 'application/json'
          }
        }
      );

      return response.data.results || [];
    } catch (error) {
      console.error('Error getting conversion actions:', error.message);
      return [];
    }
  }

  /**
   * Fetch leads from a specific conversion action
   */
  async fetchLeadsFromConversionAction(action, accessToken) {
    try {
      // Note: Google Ads doesn't provide a direct API to fetch lead form submissions
      // This is a simplified implementation. In practice, you would need to:
      // 1. Set up webhooks for conversion tracking
      // 2. Use Google Ads API to get conversion data
      // 3. Cross-reference with your lead forms

      // For demonstration, we'll simulate fetching leads
      // In a real implementation, you would integrate with Google Forms API
      // or use webhook endpoints to receive lead data

      console.log(`📋 Checking conversion action: ${action.name}`);
      
      // This is where you would implement the actual lead fetching logic
      // based on your specific Google Ads setup and lead form integration
      
      return 0; // Placeholder - no new leads found
    } catch (error) {
      console.error(`Error fetching leads from conversion action ${action.id}:`, error.message);
      return 0;
    }
  }

  /**
   * Process lead data from Google Ads webhook
   */
  async processWebhookLead(leadData) {
    try {
      const leadInfo = this.extractLeadData(leadData);
      
      if (leadInfo) {
        // Check if lead already exists
        const existingLead = await Lead.findOne({
          where: { external_id: leadInfo.external_id }
        });

        if (!existingLead) {
          const lead = await Lead.create({
            name: leadInfo.name,
            email: leadInfo.email,
            contact: leadInfo.contact,
            source: 'Google',
            campaign: leadInfo.campaign,
            service: leadInfo.service,
            external_id: leadInfo.external_id,
            metadata: leadInfo.metadata,
            status: 'New'
          });

          // Send notification
          try {
            await notificationService.sendLeadNotification(lead);
          } catch (notificationError) {
            console.error('Notification error:', notificationError);
          }

          return lead;
        }
      }

      return null;
    } catch (error) {
      console.error('Error processing Google Ads lead:', error.message);
      return null;
    }
  }

  /**
   * Extract lead data from Google Ads webhook
   */
  extractLeadData(leadData) {
    try {
      const { id, customer_id, campaign_id, ad_group_id, gclid, lead_type, lead_data } = leadData;
      
      // Extract lead information from lead_data
      const leadInfo = {};
      if (lead_data && lead_data.lead_data) {
        lead_data.lead_data.forEach(item => {
          if (item.lead_data_type === 'EMAIL') {
            leadInfo.email = item.lead_data_value;
          } else if (item.lead_data_type === 'PHONE_NUMBER') {
            leadInfo.contact = item.lead_data_value;
          } else if (item.lead_data_type === 'FULL_NAME') {
            leadInfo.name = item.lead_data_value;
          }
        });
      }

      if (!leadInfo.name || !leadInfo.email) {
        return null;
      }

      return {
        name: leadInfo.name,
        email: leadInfo.email,
        contact: leadInfo.contact || '',
        campaign: campaign_id || '',
        service: '',
        external_id: id,
        metadata: {
          customer_id,
          campaign_id,
          ad_group_id,
          gclid,
          lead_type,
          created_time: new Date().toISOString()
        }
      };
    } catch (error) {
      console.error('Error extracting Google Ads lead data:', error);
      return null;
    }
  }

  /**
   * Test Google Ads API connection
   */
  async testConnection() {
    try {
      if (!this.developerToken || !this.customerId) {
        throw new Error('Google Ads API credentials not configured');
      }

      const accessToken = await this.getAccessToken();
      
      const response = await axios.post(
        `${this.baseUrl}/customers/${this.customerId}:search`,
        {
          query: 'SELECT customer.id, customer.descriptive_name FROM customer LIMIT 1'
        },
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'developer-token': this.developerToken,
            'Content-Type': 'application/json'
          }
        }
      );

      return {
        success: true,
        data: response.data.results[0] || {}
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }
}

module.exports = new GoogleAdsService();

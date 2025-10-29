const axios = require('axios');
const Lead = require('../models/Lead');
const notificationService = require('./notificationService');

class MetaService {
  constructor() {
    this.accessToken = process.env.META_ACCESS_TOKEN;
    this.pageId = process.env.META_PAGE_ID;
    this.baseUrl = 'https://graph.facebook.com/v18.0';
  }

  /**
   * Fetch leads from Meta Lead Ads
   */
  async fetchLeads() {
    try {
      if (!this.accessToken || !this.pageId) {
        throw new Error('Meta API credentials not configured');
      }

      console.log('🔍 Fetching leads from Meta...');
      
      // Get all leadgen forms for the page
      const formsResponse = await axios.get(
        `${this.baseUrl}/${this.pageId}/leadgen_forms`,
        {
          params: {
            access_token: this.accessToken,
            fields: 'id,name,status,created_time'
          }
        }
      );

      const forms = formsResponse.data.data;
      console.log(`📋 Found ${forms.length} leadgen forms`);

      let totalNewLeads = 0;

      for (const form of forms) {
        if (form.status === 'ACTIVE') {
          const newLeads = await this.fetchLeadsFromForm(form.id);
          totalNewLeads += newLeads;
        }
      }

      console.log(`✅ Meta sync completed. ${totalNewLeads} new leads processed.`);
      return { success: true, newLeads: totalNewLeads };
    } catch (error) {
      console.error('❌ Meta service error:', error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * Fetch leads from a specific form
   */
  async fetchLeadsFromForm(formId) {
    try {
      // Get leads from the form
      const leadsResponse = await axios.get(
        `${this.baseUrl}/${formId}/leads`,
        {
          params: {
            access_token: this.accessToken,
            fields: 'id,created_time,field_data,adgroup_id,ad_id'
          }
        }
      );

      const leads = leadsResponse.data.data;
      let newLeadsCount = 0;

      for (const leadData of leads) {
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
              source: 'Meta',
              campaign: leadInfo.campaign,
              service: leadInfo.service,
              external_id: leadInfo.external_id,
              metadata: leadInfo.metadata,
              status: 'New'
            });

            newLeadsCount++;

            // Send notification
            try {
              await notificationService.sendLeadNotification(lead);
            } catch (notificationError) {
              console.error('Notification error:', notificationError);
            }
          }
        }
      }

      return newLeadsCount;
    } catch (error) {
      console.error(`Error fetching leads from form ${formId}:`, error.message);
      return 0;
    }
  }

  /**
   * Extract lead data from Meta API response
   */
  extractLeadData(leadData) {
    try {
      const fieldData = leadData.field_data || [];
      
      let name = '';
      let email = '';
      let contact = '';
      let campaign = '';
      let service = '';

      fieldData.forEach(field => {
        switch (field.name) {
          case 'full_name':
            name = field.values[0];
            break;
          case 'email':
            email = field.values[0];
            break;
          case 'phone_number':
            contact = field.values[0];
            break;
          case 'campaign_name':
            campaign = field.values[0];
            break;
          case 'service_interest':
            service = field.values[0];
            break;
        }
      });

      if (!name || !email) {
        return null;
      }

      return {
        name,
        email,
        contact: contact || '',
        campaign: campaign || '',
        service: service || '',
        external_id: leadData.id,
        metadata: {
          adgroup_id: leadData.adgroup_id,
          ad_id: leadData.ad_id,
          created_time: leadData.created_time
        }
      };
    } catch (error) {
      console.error('Error extracting Meta lead data:', error);
      return null;
    }
  }

  /**
   * Test Meta API connection
   */
  async testConnection() {
    try {
      if (!this.accessToken || !this.pageId) {
        throw new Error('Meta API credentials not configured');
      }

      const response = await axios.get(
        `${this.baseUrl}/${this.pageId}`,
        {
          params: {
            access_token: this.accessToken,
            fields: 'id,name'
          }
        }
      );

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }
}

module.exports = new MetaService();

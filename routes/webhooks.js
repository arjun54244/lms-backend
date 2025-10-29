const express = require('express');
const Lead = require('../models/Lead');
const notificationService = require('../services/notificationService');

const router = express.Router();

// Webhook endpoint for website form submissions
router.post('/website', async (req, res, next) => {
  try {
    const { name, email, contact, campaign, service, notes } = req.body;

    // Validate required fields
    if (!name || !email || !contact) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: name, email, contact'
      });
    }

    // Check if lead already exists
    const existingLead = await Lead.findOne({
      where: { email: email }
    });

    if (existingLead) {
      return res.status(409).json({
        success: false,
        message: 'Lead with this email already exists',
        data: existingLead
      });
    }

    // Create new lead
    const lead = await Lead.create({
      name,
      email,
      contact,
      source: 'Website',
      campaign: campaign || null,
      service: service || null,
      notes: notes || null,
      status: 'New'
    });

    // Send real-time update via WebSocket
    const io = req.app.get('io');
    if (io) {
      io.to('dashboard').emit('new-lead', {
        type: 'NEW_LEAD',
        data: lead
      });
    }

    // Send notifications
    try {
      await notificationService.sendLeadNotification(lead);
    } catch (notificationError) {
      console.error('Notification error:', notificationError);
    }

    res.status(201).json({
      success: true,
      message: 'Lead created successfully',
      data: lead
    });
  } catch (error) {
    next(error);
  }
});

// Webhook endpoint for Meta (Facebook/Instagram) leads
router.post('/meta', async (req, res, next) => {
  try {
    const { entry } = req.body;

    if (!entry || !Array.isArray(entry)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid webhook payload'
      });
    }

    const processedLeads = [];

    for (const item of entry) {
      if (item.changes) {
        for (const change of item.changes) {
          if (change.field === 'leadgen' && change.value) {
            const leadData = change.value;
            
            // Extract lead information from Meta webhook
            const leadInfo = extractMetaLeadData(leadData);
            
            if (leadInfo) {
              // Check if lead already exists by external_id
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

                processedLeads.push(lead);

                // Send real-time update
                const io = req.app.get('io');
                if (io) {
                  io.to('dashboard').emit('new-lead', {
                    type: 'NEW_LEAD',
                    data: lead
                  });
                }

                // Send notifications
                try {
                  await notificationService.sendLeadNotification(lead);
                } catch (notificationError) {
                  console.error('Notification error:', notificationError);
                }
              }
            }
          }
        }
      }
    }

    res.json({
      success: true,
      message: `Processed ${processedLeads.length} leads from Meta`,
      data: processedLeads
    });
  } catch (error) {
    next(error);
  }
});

// Webhook endpoint for Google Ads leads
router.post('/google-ads', async (req, res, next) => {
  try {
    const { leads } = req.body;

    if (!leads || !Array.isArray(leads)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid webhook payload'
      });
    }

    const processedLeads = [];

    for (const leadData of leads) {
      const leadInfo = extractGoogleAdsLeadData(leadData);
      
      if (leadInfo) {
        // Check if lead already exists by external_id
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

          processedLeads.push(lead);

          // Send real-time update
          const io = req.app.get('io');
          if (io) {
            io.to('dashboard').emit('new-lead', {
              type: 'NEW_LEAD',
              data: lead
            });
          }

          // Send notifications
          try {
            await notificationService.sendLeadNotification(lead);
          } catch (notificationError) {
            console.error('Notification error:', notificationError);
          }
        }
      }
    }

    res.json({
      success: true,
      message: `Processed ${processedLeads.length} leads from Google Ads`,
      data: processedLeads
    });
  } catch (error) {
    next(error);
  }
});

// Helper function to extract lead data from Meta webhook
function extractMetaLeadData(leadData) {
  try {
    const formData = leadData.leadgen_id ? leadData : leadData;
    const fieldData = formData.field_data || [];
    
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
      external_id: formData.leadgen_id || formData.id,
      metadata: {
        page_id: formData.page_id,
        adgroup_id: formData.adgroup_id,
        ad_id: formData.ad_id,
        form_id: formData.form_id,
        created_time: formData.created_time
      }
    };
  } catch (error) {
    console.error('Error extracting Meta lead data:', error);
    return null;
  }
}

// Helper function to extract lead data from Google Ads webhook
function extractGoogleAdsLeadData(leadData) {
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

module.exports = router;

const nodemailer = require('nodemailer');

class NotificationService {
  constructor() {
    this.setupEmailTransporter();
  }

  /**
   * Setup email transporter
   */
  setupEmailTransporter() {
    this.emailTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: Number(process.env.SMTP_PORT) === 465, // true for 465, false for others
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
  }

  /**
   * Setup SMS client
   */
  // SMS disabled per project requirements

  /**
   * Send lead notification (email + SMS)
   */
  async sendLeadNotification(lead) {
    try {
      const promises = [];

      // Send email notification
      promises.push(this.sendEmailNotification(lead));

      await Promise.allSettled(promises);
      console.log(`📧 Notifications sent for lead: ${lead.name} (${lead.email})`);
    } catch (error) {
      console.error('Error sending notifications:', error.message);
    }
  }

  /**
   * Send email notification
   */
  async sendEmailNotification(lead) {
    try {
      if (!this.emailTransporter || !process.env.ADMIN_EMAIL) {
        console.log('Email not configured, skipping email notification');
        return;
      }

      const mailOptions = {
        from: `"${process.env.FROM_NAME}" <${process.env.FROM_EMAIL}>`,
        to: process.env.ADMIN_EMAIL,
        subject: `🎯 New Lead: ${lead.name} from ${lead.source}`,
        html: this.generateEmailTemplate(lead)
      };

      await this.emailTransporter.sendMail(mailOptions);
      console.log(`📧 Email notification sent for lead: ${lead.name}`);
    } catch (error) {
      console.error('Email notification error:', error.message);
    }
  }

  /**
   * Send SMS notification
   */
  // SMS notification disabled

  /**
   * Generate email template
   */
  generateEmailTemplate(lead) {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>New Lead Notification</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
          }
          .header {
            background: linear-gradient(135deg, #007bff, #0056b3);
            color: white;
            padding: 20px;
            border-radius: 8px 8px 0 0;
            text-align: center;
          }
          .content {
            background: #f8f9fa;
            padding: 20px;
            border-radius: 0 0 8px 8px;
          }
          .lead-info {
            background: white;
            padding: 20px;
            border-radius: 8px;
            margin: 20px 0;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
          }
          .field {
            margin: 10px 0;
            padding: 8px 0;
            border-bottom: 1px solid #eee;
          }
          .field:last-child {
            border-bottom: none;
          }
          .label {
            font-weight: bold;
            color: #007bff;
            display: inline-block;
            width: 120px;
          }
          .value {
            color: #333;
          }
          .status {
            display: inline-block;
            padding: 4px 12px;
            border-radius: 20px;
            font-size: 12px;
            font-weight: bold;
            text-transform: uppercase;
          }
          .status-new {
            background: #d4edda;
            color: #155724;
          }
          .source {
            display: inline-block;
            padding: 4px 12px;
            border-radius: 20px;
            font-size: 12px;
            font-weight: bold;
            text-transform: uppercase;
          }
          .source-website {
            background: #e2e3e5;
            color: #383d41;
          }
          .source-meta {
            background: #cce5ff;
            color: #004085;
          }
          .source-google {
            background: #d1ecf1;
            color: #0c5460;
          }
          .footer {
            text-align: center;
            margin-top: 20px;
            color: #6c757d;
            font-size: 12px;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>🎯 New Lead Alert</h1>
          <p>A new lead has been captured in your Lead Management System</p>
        </div>
        
        <div class="content">
          <div class="lead-info">
            <div class="field">
              <span class="label">Name:</span>
              <span class="value">${lead.name}</span>
            </div>
            <div class="field">
              <span class="label">Email:</span>
              <span class="value">${lead.email}</span>
            </div>
            <div class="field">
              <span class="label">Contact:</span>
              <span class="value">${lead.contact}</span>
            </div>
            <div class="field">
              <span class="label">Source:</span>
              <span class="source source-${lead.source.toLowerCase()}">${lead.source}</span>
            </div>
            <div class="field">
              <span class="label">Status:</span>
              <span class="status status-${lead.status.toLowerCase()}">${lead.status}</span>
            </div>
            ${lead.campaign ? `
            <div class="field">
              <span class="label">Campaign:</span>
              <span class="value">${lead.campaign}</span>
            </div>
            ` : ''}
            ${lead.service ? `
            <div class="field">
              <span class="label">Service:</span>
              <span class="value">${lead.service}</span>
            </div>
            ` : ''}
            ${lead.notes ? `
            <div class="field">
              <span class="label">Notes:</span>
              <span class="value">${lead.notes}</span>
            </div>
            ` : ''}
            <div class="field">
              <span class="label">Created:</span>
              <span class="value">${new Date(lead.created_at).toLocaleString()}</span>
            </div>
          </div>
        </div>
        
        <div class="footer">
          <p>This notification was sent by your Lead Management System</p>
          <p>Lead ID: ${lead.id}</p>
        </div>
      </body>
      </html>
    `;
  }

  /**
   * Send custom email
   */
  async sendCustomEmail(to, subject, html) {
    try {
      if (!this.emailTransporter) {
        throw new Error('Email transporter not configured');
      }

      const mailOptions = {
        from: `"${process.env.FROM_NAME}" <${process.env.FROM_EMAIL}>`,
        to: to,
        subject: subject,
        html: html
      };

      await this.emailTransporter.sendMail(mailOptions);
      return { success: true };
    } catch (error) {
      console.error('Custom email error:', error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * Send custom SMS
   */
  async sendCustomSMS(to, message) {
    try {
      if (!this.smsClient) {
        throw new Error('SMS client not configured');
      }

      await this.smsClient.messages.create({
        body: message,
        from: process.env.TWILIO_PHONE_NUMBER,
        to: to
      });

      return { success: true };
    } catch (error) {
      console.error('Custom SMS error:', error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * Test email configuration
   */
  async testEmail() {
    try {
      if (!this.emailTransporter) {
        return { success: false, error: 'Email transporter not configured' };
      }

      await this.emailTransporter.verify();
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Test SMS configuration
   */
  async testSMS() {
    return { success: false, error: 'SMS disabled in this project' };
  }
}

module.exports = new NotificationService();

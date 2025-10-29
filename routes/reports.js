const express = require('express');
const { Op } = require('sequelize');
const XLSX = require('xlsx');
const puppeteer = require('puppeteer');
const Lead = require('../models/Lead');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Generate Excel report
router.get('/download/excel', async (req, res, next) => {
  try {
    const { startDate, endDate, source, status } = req.query;
    
    const whereClause = {};
    
    if (startDate || endDate) {
      whereClause.created_at = {};
      if (startDate) {
        whereClause.created_at[Op.gte] = new Date(startDate);
      }
      if (endDate) {
        whereClause.created_at[Op.lte] = new Date(endDate);
      }
    }
    
    if (source) {
      whereClause.source = source;
    }
    
    if (status) {
      whereClause.status = status;
    }

    const leads = await Lead.findAll({
      where: whereClause,
      order: [['created_at', 'DESC']]
    });

    // Prepare data for Excel
    const excelData = leads.map(lead => ({
      'ID': lead.id,
      'Name': lead.name,
      'Email': lead.email,
      'Contact': lead.contact,
      'Source': lead.source,
      'Campaign': lead.campaign || '',
      'Service': lead.service || '',
      'Status': lead.status,
      'Notes': lead.notes || '',
      'Created At': lead.created_at.toISOString().split('T')[0],
      'Updated At': lead.updated_at.toISOString().split('T')[0]
    }));

    // Create workbook and worksheet
    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(excelData);
    
    // Set column widths
    const columnWidths = [
      { wch: 8 },  // ID
      { wch: 20 }, // Name
      { wch: 30 }, // Email
      { wch: 15 }, // Contact
      { wch: 12 }, // Source
      { wch: 20 }, // Campaign
      { wch: 20 }, // Service
      { wch: 12 }, // Status
      { wch: 30 }, // Notes
      { wch: 12 }, // Created At
      { wch: 12 }  // Updated At
    ];
    worksheet['!cols'] = columnWidths;

    XLSX.utils.book_append_sheet(workbook, worksheet, 'Leads');

    // Generate buffer
    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    // Set headers
    const filename = `leads-report-${new Date().toISOString().split('T')[0]}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', buffer.length);

    res.send(buffer);
  } catch (error) {
    next(error);
  }
});

// Generate PDF report
router.get('/download/pdf', async (req, res, next) => {
  try {
    const { startDate, endDate, source, status } = req.query;
    
    const whereClause = {};
    
    if (startDate || endDate) {
      whereClause.created_at = {};
      if (startDate) {
        whereClause.created_at[Op.gte] = new Date(startDate);
      }
      if (endDate) {
        whereClause.created_at[Op.lte] = new Date(endDate);
      }
    }
    
    if (source) {
      whereClause.source = source;
    }
    
    if (status) {
      whereClause.status = status;
    }

    const leads = await Lead.findAll({
      where: whereClause,
      order: [['created_at', 'DESC']]
    });

    // Generate HTML for PDF
    const html = generateLeadsHTML(leads, { startDate, endDate, source, status });

    // Generate PDF using Puppeteer
    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle0' });
    
    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: {
        top: '20px',
        right: '20px',
        bottom: '20px',
        left: '20px'
      }
    });

    await browser.close();

    // Set headers
    const filename = `leads-report-${new Date().toISOString().split('T')[0]}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', pdfBuffer.length);

    res.send(pdfBuffer);
  } catch (error) {
    next(error);
  }
});

// Generate HTML for PDF
function generateLeadsHTML(leads, filters) {
  const currentDate = new Date().toLocaleDateString();
  const filterText = Object.entries(filters)
    .filter(([key, value]) => value)
    .map(([key, value]) => `${key}: ${value}`)
    .join(', ');

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Leads Report</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          margin: 0;
          padding: 20px;
          color: #333;
        }
        .header {
          text-align: center;
          margin-bottom: 30px;
          border-bottom: 2px solid #007bff;
          padding-bottom: 20px;
        }
        .header h1 {
          color: #007bff;
          margin: 0;
        }
        .header p {
          margin: 5px 0;
          color: #666;
        }
        .filters {
          background: #f8f9fa;
          padding: 15px;
          border-radius: 5px;
          margin-bottom: 20px;
        }
        .filters h3 {
          margin: 0 0 10px 0;
          color: #495057;
        }
        .filters p {
          margin: 0;
          color: #6c757d;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 20px;
        }
        th, td {
          border: 1px solid #dee2e6;
          padding: 8px 12px;
          text-align: left;
        }
        th {
          background-color: #007bff;
          color: white;
          font-weight: bold;
        }
        tr:nth-child(even) {
          background-color: #f8f9fa;
        }
        .status-new { color: #28a745; font-weight: bold; }
        .status-contacted { color: #ffc107; font-weight: bold; }
        .status-qualified { color: #17a2b8; font-weight: bold; }
        .status-converted { color: #28a745; font-weight: bold; }
        .status-lost { color: #dc3545; font-weight: bold; }
        .source-website { color: #6c757d; }
        .source-meta { color: #1877f2; }
        .source-google { color: #4285f4; }
        .footer {
          margin-top: 30px;
          text-align: center;
          color: #6c757d;
          font-size: 12px;
        }
      </style>
    </head>
    <body>
      <div class="header">
        <h1>Leads Report</h1>
        <p>Generated on: ${currentDate}</p>
        <p>Total Leads: ${leads.length}</p>
      </div>
      
      ${filterText ? `
        <div class="filters">
          <h3>Applied Filters:</h3>
          <p>${filterText}</p>
        </div>
      ` : ''}
      
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Name</th>
            <th>Email</th>
            <th>Contact</th>
            <th>Source</th>
            <th>Campaign</th>
            <th>Service</th>
            <th>Status</th>
            <th>Created At</th>
          </tr>
        </thead>
        <tbody>
          ${leads.map(lead => `
            <tr>
              <td>${lead.id}</td>
              <td>${lead.name}</td>
              <td>${lead.email}</td>
              <td>${lead.contact}</td>
              <td><span class="source-${lead.source.toLowerCase()}">${lead.source}</span></td>
              <td>${lead.campaign || '-'}</td>
              <td>${lead.service || '-'}</td>
              <td><span class="status-${lead.status.toLowerCase()}">${lead.status}</span></td>
              <td>${lead.created_at.toISOString().split('T')[0]}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
      
      <div class="footer">
        <p>This report was generated by Lead Management System</p>
      </div>
    </body>
    </html>
  `;
}

module.exports = router;

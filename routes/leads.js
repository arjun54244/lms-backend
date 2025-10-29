const express = require('express');
const { Op } = require('sequelize');
const Lead = require('../models/Lead');
const { authenticateToken } = require('../middleware/auth');
const { validateLead, validateLeadUpdate } = require('../middleware/validation');
const { sanitizeLeadInput } = require('../middleware/sanitize');
const notificationService = require('../services/notificationService');

const router = express.Router();

// Get all leads with filtering, sorting, and pagination
router.get('/', async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 10,
      search,
      source,
      status,
      sortBy = 'created_at',
      sortOrder = 'DESC',
      startDate,
      endDate
    } = req.query;

    const offset = (page - 1) * limit;
    const whereClause = {};

    // Search filter
    if (search) {
      whereClause[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
        { email: { [Op.like]: `%${search}%` } },
        { contact: { [Op.like]: `%${search}%` } }
      ];
    }

    // Source filter
    if (source) {
      whereClause.source = source;
    }

    // Status filter
    if (status) {
      whereClause.status = status;
    }

    // Date range filter
    if (startDate || endDate) {
      whereClause.created_at = {};
      if (startDate) {
        whereClause.created_at[Op.gte] = new Date(startDate);
      }
      if (endDate) {
        whereClause.created_at[Op.lte] = new Date(endDate);
      }
    }

    const { count, rows: leads } = await Lead.findAndCountAll({
      where: whereClause,
      order: [[sortBy, sortOrder.toUpperCase()]],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    res.json({
      success: true,
      data: {
        leads,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(count / limit),
          totalLeads: count,
          hasNextPage: page < Math.ceil(count / limit),
          hasPrevPage: page > 1
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

// Get lead by ID
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const lead = await Lead.findByPk(id);

    if (!lead) {
      return res.status(404).json({
        success: false,
        message: 'Lead not found'
      });
    }

    res.json({
      success: true,
      data: lead
    });
  } catch (error) {
    next(error);
  }
});

// Create new lead
router.post('/', sanitizeLeadInput, validateLead, async (req, res, next) => {
  try {
    const leadData = req.body;

    const lead = await Lead.create(leadData);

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
      // Don't fail the request if notification fails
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

// Update lead
router.put('/:id', validateLeadUpdate, async (req, res, next) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const lead = await Lead.findByPk(id);
    if (!lead) {
      return res.status(404).json({
        success: false,
        message: 'Lead not found'
      });
    }

    await lead.update(updateData);

    // Send real-time update via WebSocket
    const io = req.app.get('io');
    if (io) {
      io.to('dashboard').emit('lead-updated', {
        type: 'LEAD_UPDATED',
        data: lead
      });
    }

    res.json({
      success: true,
      message: 'Lead updated successfully',
      data: lead
    });
  } catch (error) {
    next(error);
  }
});

// Delete lead
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const lead = await Lead.findByPk(id);

    if (!lead) {
      return res.status(404).json({
        success: false,
        message: 'Lead not found'
      });
    }

    await lead.destroy();

    // Send real-time update via WebSocket
    const io = req.app.get('io');
    if (io) {
      io.to('dashboard').emit('lead-deleted', {
        type: 'LEAD_DELETED',
        data: { id: lead.id }
      });
    }

    res.json({
      success: true,
      message: 'Lead deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

// Get lead statistics
router.get('/stats/overview', async (req, res, next) => {
  try {
    const totalLeads = await Lead.count();
    
    const leadsBySource = await Lead.findAll({
      attributes: [
        'source',
        [Lead.sequelize.fn('COUNT', Lead.sequelize.col('id')), 'count']
      ],
      group: ['source']
    });

    const leadsByStatus = await Lead.findAll({
      attributes: [
        'status',
        [Lead.sequelize.fn('COUNT', Lead.sequelize.col('id')), 'count']
      ],
      group: ['status']
    });

    const todayLeads = await Lead.count({
      where: {
        created_at: {
          [Op.gte]: new Date(new Date().setHours(0, 0, 0, 0))
        }
      }
    });

    const thisWeekLeads = await Lead.count({
      where: {
        created_at: {
          [Op.gte]: new Date(new Date().setDate(new Date().getDate() - 7))
        }
      }
    });

    res.json({
      success: true,
      data: {
        totalLeads,
        todayLeads,
        thisWeekLeads,
        leadsBySource: leadsBySource.reduce((acc, item) => {
          acc[item.source] = parseInt(item.dataValues.count);
          return acc;
        }, {}),
        leadsByStatus: leadsByStatus.reduce((acc, item) => {
          acc[item.status] = parseInt(item.dataValues.count);
          return acc;
        }, {})
      }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

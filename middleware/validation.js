const Joi = require('joi');

const validateLead = (req, res, next) => {
  const schema = Joi.object({
    name: Joi.string().min(2).max(255).required(),
    contact: Joi.string().pattern(/^[\+]?[1-9][\d]{0,15}$/).required(),
    email: Joi.string().email().required(),
    source: Joi.string().valid('Website', 'Meta', 'Google').default('Website'),
    campaign: Joi.string().max(255).optional(),
    service: Joi.string().max(255).optional(),
    status: Joi.string().valid('New', 'Contacted', 'Qualified', 'Converted', 'Lost').default('New'),
    notes: Joi.string().optional(),
    external_id: Joi.string().max(255).optional(),
    metadata: Joi.object().optional()
  });

  const { error } = schema.validate(req.body);
  if (error) {
    return res.status(400).json({
      success: false,
      message: 'Validation error',
      errors: error.details.map(detail => detail.message)
    });
  }
  next();
};

const validateLeadUpdate = (req, res, next) => {
  const schema = Joi.object({
    name: Joi.string().min(2).max(255).optional(),
    contact: Joi.string().pattern(/^[\+]?[1-9][\d]{0,15}$/).optional(),
    email: Joi.string().email().optional(),
    source: Joi.string().valid('Website', 'Meta', 'Google').optional(),
    campaign: Joi.string().max(255).optional(),
    service: Joi.string().max(255).optional(),
    status: Joi.string().valid('New', 'Contacted', 'Qualified', 'Converted', 'Lost').optional(),
    notes: Joi.string().optional(),
    external_id: Joi.string().max(255).optional(),
    metadata: Joi.object().optional()
  });

  const { error } = schema.validate(req.body);
  if (error) {
    return res.status(400).json({
      success: false,
      message: 'Validation error',
      errors: error.details.map(detail => detail.message)
    });
  }
  next();
};

module.exports = { validateLead, validateLeadUpdate };

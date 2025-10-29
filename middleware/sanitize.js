function sanitizeLeadInput(req, res, next) {
  try {
    if (req.body && typeof req.body.contact === 'string') {
      const raw = req.body.contact;
      const cleaned = raw.replace(/[^+\d]/g, '');
      // Ensure only one leading + and digits afterwards
      const normalized = cleaned.startsWith('+')
        ? '+' + cleaned.slice(1).replace(/\+/g, '')
        : cleaned.replace(/\+/g, '');
      req.body.contact = normalized;
    }
    next();
  } catch (e) {
    next(e);
  }
}

module.exports = { sanitizeLeadInput };



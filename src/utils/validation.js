const { body, validationResult } = require('express-validator');

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array(),
    });
  }
  next();
};

// Shop validation rules
const shopValidation = [
  body('name').trim().notEmpty().withMessage('Shop name is required'),
  body('owner').trim().notEmpty().withMessage('Owner name is required'),
  body('phone').trim().notEmpty().withMessage('Phone is required'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('smtp_app_password').notEmpty().withMessage('SMTP app password is required'),
  body('username').trim().notEmpty().withMessage('Username is required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
];

// Customer validation rules
const customerValidation = [
  body('name').trim().notEmpty().withMessage('Customer name is required'),
  body('phone').trim().notEmpty().withMessage('Phone is required'),
  body('email').optional().isEmail().withMessage('Valid email is required if provided'),
];

// Debt validation rules
const debtValidation = [
  body('customer_id').isInt().withMessage('Valid customer ID is required'),
  body('amount').isFloat({ min: 0.01 }).withMessage('Amount must be greater than 0'),
  body('taken_at').isISO8601().withMessage('Valid taken date is required'),
  body('due_at').isISO8601().withMessage('Valid due date is required'),
];

module.exports = {
  handleValidationErrors,
  shopValidation,
  customerValidation,
  debtValidation,
};


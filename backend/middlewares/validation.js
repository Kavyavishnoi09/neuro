const { body, param, query, validationResult } = require('express-validator');

// Handle validation errors
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map(error => ({
        field: error.path,
        message: error.msg,
        value: error.value
      }))
    });
  }
  next();
};

// User validation rules
const validateUserRegistration = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters'),
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long'),
  handleValidationErrors
];

const validateUserLogin = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('password')
    .notEmpty()
    .withMessage('Password is required'),
  handleValidationErrors
];

// Idea validation rules
const validateIdeaCreation = [
  body('title')
    .trim()
    .isLength({ min: 5, max: 200 })
    .withMessage('Title must be between 5 and 200 characters'),
  body('description')
    .trim()
    .isLength({ min: 20, max: 2000 })
    .withMessage('Description must be between 20 and 2000 characters'),
  body('category')
    .optional()
    .isIn(['technology', 'healthcare', 'finance', 'education', 'environment', 'social', 'other'])
    .withMessage('Invalid category'),
  body('targetAmount')
    .optional()
    .isNumeric()
    .isFloat({ min: 0 })
    .withMessage('Target amount must be a positive number'),
  body('equityOffered')
    .optional()
    .isNumeric()
    .isFloat({ min: 0, max: 100 })
    .withMessage('Equity offered must be between 0 and 100'),
  handleValidationErrors
];

const validateIdeaUpdate = [
  body('title')
    .optional()
    .trim()
    .isLength({ min: 5, max: 200 })
    .withMessage('Title must be between 5 and 200 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ min: 20, max: 2000 })
    .withMessage('Description must be between 20 and 2000 characters'),
  body('status')
    .optional()
    .isIn(['draft', 'published', 'archived'])
    .withMessage('Invalid status'),
  handleValidationErrors
];

// Funding validation rules
const validateFunding = [
  body('amount')
    .isNumeric()
    .isFloat({ min: 100 })
    .withMessage('Amount must be at least 100'),
  body('equityPercentage')
    .optional()
    .isNumeric()
    .isFloat({ min: 0, max: 100 })
    .withMessage('Equity percentage must be between 0 and 100'),
  body('paymentMethod')
    .isIn(['stripe', 'razorpay', 'wallet'])
    .withMessage('Invalid payment method'),
  handleValidationErrors
];

// Patent validation rules
const validatePatentRequest = [
  body('title')
    .trim()
    .isLength({ min: 5, max: 200 })
    .withMessage('Patent title must be between 5 and 200 characters'),
  body('description')
    .trim()
    .isLength({ min: 50, max: 5000 })
    .withMessage('Patent description must be between 50 and 5000 characters'),
  body('claims')
    .isArray({ min: 1 })
    .withMessage('At least one claim is required'),
  body('claims.*')
    .trim()
    .isLength({ min: 10, max: 500 })
    .withMessage('Each claim must be between 10 and 500 characters'),
  handleValidationErrors
];

// KYC validation rules
const validateKYCStart = [
  body('aadhaarNumber')
    .optional()
    .matches(/^[0-9]{12}$/)
    .withMessage('Aadhaar number must be 12 digits'),
  body('panNumber')
    .optional()
    .matches(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/)
    .withMessage('PAN number must be in format: ABCDE1234F'),
  body()
    .custom((value, { req }) => {
      if (!req.body.aadhaarNumber && !req.body.panNumber) {
        throw new Error('At least one document (Aadhaar or PAN) is required');
      }
      return true;
    }),
  handleValidationErrors
];

// Promotion validation rules
const validatePromotion = [
  body('type')
    .isIn(['featured', 'boosted', 'sponsored', 'premium'])
    .withMessage('Invalid promotion type'),
  body('amount')
    .isNumeric()
    .isFloat({ min: 100 })
    .withMessage('Amount must be at least 100'),
  body('duration')
    .isNumeric()
    .isInt({ min: 1, max: 365 })
    .withMessage('Duration must be between 1 and 365 days'),
  body('startDate')
    .isISO8601()
    .withMessage('Start date must be a valid date'),
  handleValidationErrors
];

// Parameter validation
const validateObjectId = (paramName) => [
  param(paramName)
    .isMongoId()
    .withMessage(`Invalid ${paramName} ID`),
  handleValidationErrors
];

// Query validation
const validatePagination = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  handleValidationErrors
];

module.exports = {
  handleValidationErrors,
  validateUserRegistration,
  validateUserLogin,
  validateIdeaCreation,
  validateIdeaUpdate,
  validateFunding,
  validatePatentRequest,
  validateKYCStart,
  validatePromotion,
  validateObjectId,
  validatePagination
};

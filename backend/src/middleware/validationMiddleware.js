const mongoose = require('mongoose');

/**
 * Validates whether a request parameter is a valid MongoDB ObjectId.
 * @param {string} paramName - Parameter name in req.params (default: 'id')
 */
const validateObjectId = (paramName = 'id') => {
  return (req, res, next) => {
    const id = req.params[paramName];
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: `Invalid identifier format: ${paramName} '${id || ''}' is not a valid ObjectId`,
      });
    }
    next();
  };
};

/**
 * Validates registration payload
 */
const validateRegisterInput = (req, res, next) => {
  const { name, email, password } = req.body;

  if (!name || typeof name !== 'string' || name.trim().length < 2) {
    return res.status(400).json({
      success: false,
      message: 'Name is required and must be at least 2 characters long',
    });
  }

  const emailRegex = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,})+$/;
  if (!email || !emailRegex.test(email.trim())) {
    return res.status(400).json({
      success: false,
      message: 'Please provide a valid email address',
    });
  }

  if (!password || password.length < 6) {
    return res.status(400).json({
      success: false,
      message: 'Password must be at least 6 characters long',
    });
  }

  next();
};

/**
 * Validates login payload
 */
const validateLoginInput = (req, res, next) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: 'Please provide both email and password',
    });
  }

  next();
};

/**
 * Validates numeric fields such as price and duration
 */
const validateNonNegativeNumber = (field, name = field) => {
  return (req, res, next) => {
    if (req.body[field] !== undefined) {
      const val = Number(req.body[field]);
      if (isNaN(val) || val < 0) {
        return res.status(400).json({
          success: false,
          message: `${name} must be a positive number or zero`,
        });
      }
    }
    next();
  };
};

module.exports = {
  validateObjectId,
  validateRegisterInput,
  validateLoginInput,
  validateNonNegativeNumber,
};

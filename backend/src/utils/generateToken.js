const jwt = require('jsonwebtoken');

/**
 * Generates a signed JSON Web Token (JWT)
 * @param {string} userId - The MongoDB User ObjectId
 * @param {string} role - The User role
 * @returns {string} Signed JWT token
 */
const generateToken = (userId, role = 'user') => {
  const secret = process.env.JWT_SECRET || 'smartwarranty_fallback_jwt_secret_key';
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';

  return jwt.sign({ id: userId, role }, secret, {
    expiresIn,
  });
};

module.exports = generateToken;

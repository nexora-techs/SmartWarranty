/**
 * Reusable Pagination Utilities
 */

/**
 * Parses and sanitizes pagination parameters from an Express request query
 * @param {Object} query - req.query object
 * @param {number} defaultLimit - Default items per page (default: 10)
 * @param {number} maxLimit - Upper bound limit (default: 100)
 * @returns {{ page: number, limit: number, skip: number }}
 */
const getPaginationOptions = (query, defaultLimit = 10, maxLimit = 100) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.max(1, Math.min(maxLimit, parseInt(query.limit, 10) || defaultLimit));
  const skip = (page - 1) * limit;

  return { page, limit, skip };
};

/**
 * Standardizes paginated API response payload
 * @param {Array} data - Array of records
 * @param {number} total - Total document count matching query
 * @param {number} page - Current page
 * @param {number} limit - Items per page
 * @returns {Object} Standardized paginated response object
 */
const formatPaginatedResponse = (data, total, page, limit) => {
  return {
    success: true,
    count: data.length,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
    data,
  };
};

module.exports = {
  getPaginationOptions,
  formatPaginatedResponse,
};

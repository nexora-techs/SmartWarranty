/**
 * Date utility functions for SmartWarranty platform
 */

/**
 * Calculates the warranty end date given a start date and duration in months.
 * @param {Date|string} startDate
 * @param {number} durationMonths
 * @returns {Date} Calculated end date
 */
const calculateEndDate = (startDate, durationMonths) => {
  const date = new Date(startDate);
  if (isNaN(date.getTime())) {
    throw new Error('Invalid start date provided');
  }
  const months = parseInt(durationMonths, 10) || 0;
  date.setMonth(date.getMonth() + months);
  return date;
};

/**
 * Calculates the difference in full calendar days between current date and target end date.
 * Positive number = days remaining in the future.
 * Negative number = days past (expired).
 * @param {Date|string} endDate
 * @returns {number} Days remaining
 */
const getDaysRemaining = (endDate) => {
  const target = new Date(endDate);
  if (isNaN(target.getTime())) {
    throw new Error('Invalid end date provided');
  }

  const now = new Date();
  // Normalize both dates to midnight UTC for precise calendar day calculation
  const targetUtc = Date.UTC(target.getFullYear(), target.getMonth(), target.getDate());
  const nowUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());

  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.round((targetUtc - nowUtc) / msPerDay);
};

/**
 * Determines warranty status based on days remaining.
 * @param {Date|string} endDate
 * @param {number} expiringThresholdDays - Default 30 days
 * @returns {'ACTIVE'|'EXPIRING_SOON'|'EXPIRED'}
 */
const determineWarrantyStatus = (endDate, expiringThresholdDays = 30) => {
  const daysRemaining = getDaysRemaining(endDate);

  if (daysRemaining < 0) {
    return 'EXPIRED';
  }
  if (daysRemaining <= expiringThresholdDays) {
    return 'EXPIRING_SOON';
  }
  return 'ACTIVE';
};

module.exports = {
  calculateEndDate,
  getDaysRemaining,
  determineWarrantyStatus,
};

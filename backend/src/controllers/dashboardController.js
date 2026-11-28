const { Product } = require('../models/Product');
const { Warranty } = require('../models/Warranty');
const { Service } = require('../models/Service');
const { Document } = require('../models/Document');
const { getDaysRemaining } = require('../utils/dateUtils');

/**
 * @desc    Get aggregated dashboard statistics and recent activities for logged-in user
 * @route   GET /api/dashboard
 * @access  Private
 */
const getDashboardSummary = async (req, res, next) => {
  try {
    const userId = req.user._id;

    // Execute parallel MongoDB aggregations and queries for maximum performance
    const [
      totalProducts,
      productValueStats,
      categoryStats,
      warrantyStats,
      allWarrantyDates,
      serviceStats,
      totalDocuments,
      recentProducts,
      recentServices,
      upcomingExpiries,
    ] = await Promise.all([
      // 1. Total products count
      Product.countDocuments({ userId }),

      // 2. Total asset value across all user products
      Product.aggregate([
        { $match: { userId } },
        {
          $group: {
            _id: null,
            totalAssetValue: { $sum: '$purchasePrice' },
          },
        },
      ]),

      // 3. Category-wise product count and asset value breakdown
      Product.aggregate([
        { $match: { userId } },
        {
          $group: {
            _id: '$category',
            count: { $sum: 1 },
            totalValue: { $sum: '$purchasePrice' },
          },
        },
        { $sort: { totalValue: -1, count: -1 } },
      ]),

      // 4. Warranty breakdown by status using MongoDB Aggregation
      Warranty.aggregate([
        { $match: { userId } },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
          },
        },
      ]),

      // 5. Warranty end dates for expiry timeline buckets
      Warranty.find({ userId }).select('status warrantyEndDate'),

      // 6. Service history total count & cumulative expenditure
      Service.aggregate([
        { $match: { userId } },
        {
          $group: {
            _id: null,
            totalCost: { $sum: '$serviceCost' },
            serviceCount: { $sum: 1 },
          },
        },
      ]),

      // 7. Total documents count
      Document.countDocuments({ userId }),

      // 8. Recent products (last 5 added)
      Product.find({ userId })
        .sort({ createdAt: -1 })
        .limit(5)
        .select('productName brand category purchasePrice purchaseDate createdAt'),

      // 9. Recent services (last 5 recorded)
      Service.find({ userId })
        .populate('productId', 'productName brand category')
        .sort({ serviceDate: -1 })
        .limit(5),

      // 10. Upcoming warranty expiries (next 5 expiring soonest)
      Warranty.find({
        userId,
        status: { $in: ['ACTIVE', 'EXPIRING_SOON'] },
      })
        .populate('productId', 'productName brand category modelNumber')
        .sort({ warrantyEndDate: 1 })
        .limit(5),
    ]);

    // Parse warranty breakdown array into a structured object
    let activeWarranties = 0;
    let expiringSoon = 0;
    let expiredWarranties = 0;

    warrantyStats.forEach((stat) => {
      if (stat._id === 'ACTIVE') activeWarranties = stat.count;
      else if (stat._id === 'EXPIRING_SOON') expiringSoon = stat.count;
      else if (stat._id === 'EXPIRED') expiredWarranties = stat.count;
    });

    // Compute expiry timeline buckets (next 7d, 8-30d, 31-90d, >90d, expired)
    const expiryTimeline = {
      expired: 0,
      within7Days: 0,
      within30Days: 0,
      within90Days: 0,
      beyond90Days: 0,
    };

    allWarrantyDates.forEach((w) => {
      if (!w.warrantyEndDate) return;
      const daysLeft = getDaysRemaining(w.warrantyEndDate);
      if (daysLeft < 0 || w.status === 'EXPIRED') expiryTimeline.expired++;
      else if (daysLeft <= 7) expiryTimeline.within7Days++;
      else if (daysLeft <= 30) expiryTimeline.within30Days++;
      else if (daysLeft <= 90) expiryTimeline.within90Days++;
      else expiryTimeline.beyond90Days++;
    });

    const serviceSummary = serviceStats[0] || { totalCost: 0, serviceCount: 0 };
    const totalAssetValue = productValueStats[0]?.totalAssetValue || 0;
    const categoryBreakdown = categoryStats.map((item) => ({
      category: item._id || 'Other',
      count: item.count,
      totalValue: item.totalValue,
    }));

    res.status(200).json({
      success: true,
      message: 'Dashboard summary retrieved successfully',
      data: {
        summary: {
          totalProducts,
          totalAssetValue,
          activeWarranties,
          expiringSoon,
          expiredWarranties,
          totalWarranties: activeWarranties + expiringSoon + expiredWarranties,
          serviceRecords: serviceSummary.serviceCount,
          totalServiceCost: serviceSummary.totalCost,
          totalDocuments,
        },
        analytics: {
          categoryBreakdown,
          expiryTimeline,
        },
        recentProducts,
        recentServices,
        upcomingExpiries,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardSummary,
};

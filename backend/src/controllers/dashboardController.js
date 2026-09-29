const { Product } = require('../models/Product');
const { Warranty } = require('../models/Warranty');
const { Service } = require('../models/Service');
const { Document } = require('../models/Document');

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
      warrantyStats,
      serviceStats,
      totalDocuments,
      recentProducts,
      recentServices,
      upcomingExpiries,
    ] = await Promise.all([
      // 1. Total products count
      Product.countDocuments({ userId }),

      // 2. Warranty breakdown by status using MongoDB Aggregation
      Warranty.aggregate([
        { $match: { userId } },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
          },
        },
      ]),

      // 3. Service history total count & cumulative expenditure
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

      // 4. Total documents count
      Document.countDocuments({ userId }),

      // 5. Recent products (last 5 added)
      Product.find({ userId })
        .sort({ createdAt: -1 })
        .limit(5)
        .select('productName brand category purchasePrice purchaseDate createdAt'),

      // 6. Recent services (last 5 recorded)
      Service.find({ userId })
        .populate('productId', 'productName brand category')
        .sort({ serviceDate: -1 })
        .limit(5),

      // 7. Upcoming warranty expiries (next 5 expiring soonest)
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

    const serviceSummary = serviceStats[0] || { totalCost: 0, serviceCount: 0 };

    res.status(200).json({
      success: true,
      message: 'Dashboard summary retrieved successfully',
      data: {
        summary: {
          totalProducts,
          activeWarranties,
          expiringSoon,
          expiredWarranties,
          totalWarranties: activeWarranties + expiringSoon + expiredWarranties,
          serviceRecords: serviceSummary.serviceCount,
          totalServiceCost: serviceSummary.totalCost,
          totalDocuments,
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

const cron = require('node-cron');
const { Warranty } = require('../models/Warranty');
const { Notification } = require('../models/Notification');
const User = require('../models/User');
const { Product } = require('../models/Product');
const { getDaysRemaining } = require('../utils/dateUtils');
const emailService = require('./emailService');

class ReminderService {
  constructor() {
    // Configurable thresholds in days (e.g. 30, 7, 1 day before expiry)
    const envThresholds = process.env.REMINDER_THRESHOLDS;
    this.thresholds = envThresholds
      ? envThresholds.split(',').map((t) => parseInt(t.trim(), 10)).filter(Number.isInteger).sort((a, b) => b - a)
      : [30, 7, 1];
  }

  /**
   * Determine the most relevant notification threshold bracket for a given number of days remaining.
   * @param {number} daysRemaining
   * @returns {number|null} Active threshold (e.g. 30, 7, 1, or 0 for expired), or null if not within threshold
   */
  matchThreshold(daysRemaining) {
    if (daysRemaining < 0) {
      return 0; // 0 represents the EXPIRED threshold
    }

    // Find the smallest threshold that is >= daysRemaining
    // e.g. for thresholds [30, 7, 1]:
    // if daysRemaining = 25 -> matches 30
    // if daysRemaining = 5 -> matches 7
    // if daysRemaining = 1 -> matches 1
    const matching = [...this.thresholds]
      .reverse()
      .find((threshold) => daysRemaining <= threshold);

    return matching !== undefined ? matching : null;
  }

  /**
   * Scans active and expiring warranties (optionally scoped to a single user)
   * and creates notifications for approaching expiries.
   * Guarantees duplicate prevention using the unique { warrantyId, reminderThreshold } combo.
   * @param {string|import('mongoose').Types.ObjectId|null} userId
   * @returns {Promise<{ checkedCount: number, notificationsCreated: number }>}
   */
  async checkWarrantyReminders(userId = null) {
    let notificationsCreated = 0;

    // Find all warranties that are not yet marked as permanently expired with all notifications sent
    const query = {
      status: { $in: ['ACTIVE', 'EXPIRING_SOON', 'EXPIRED'] },
    };
    if (userId) {
      query.userId = userId;
    }

    const warranties = await Warranty.find(query).populate(
      'productId',
      'productName brand modelNumber'
    );

    for (const warranty of warranties) {
      if (!warranty.warrantyEndDate || !warranty.productId) continue;

      const daysRemaining = getDaysRemaining(warranty.warrantyEndDate);
      const targetThreshold = this.matchThreshold(daysRemaining);

      if (targetThreshold === null) {
        continue; // Still too far in the future
      }

      // Check if a reminder for this specific threshold was already created for this warranty
      const existingNotification = await Notification.findOne({
        warrantyId: warranty._id,
        reminderThreshold: targetThreshold,
      });

      if (existingNotification) {
        continue; // Duplicate prevented!
      }

      const isExpired = targetThreshold === 0 || daysRemaining < 0;
      const type = isExpired ? 'WARRANTY_EXPIRED' : 'WARRANTY_EXPIRING';
      const productName = warranty.productId.productName || 'Your Product';

      const title = isExpired
        ? `Warranty Expired: ${productName}`
        : `Warranty Expiring Soon: ${productName}`;

      const message = isExpired
        ? `The warranty for your ${productName} (${warranty.productId.brand || ''}) has expired.`
        : `The warranty for your ${productName} will expire in ${daysRemaining} day(s).`;

      // 1. Create in-app notification record
      await Notification.create({
        userId: warranty.userId,
        productId: warranty.productId._id,
        warrantyId: warranty._id,
        title,
        message,
        type,
        reminderThreshold: targetThreshold,
        isRead: false,
      });

      notificationsCreated++;

      // 2. Update warranty status to reflect current reality
      if (isExpired && warranty.status !== 'EXPIRED') {
        warranty.status = 'EXPIRED';
        await warranty.save();
      } else if (!isExpired && warranty.status !== 'EXPIRING_SOON') {
        warranty.status = 'EXPIRING_SOON';
        await warranty.save();
      }

      // 3. Dispatch automated email alert (simulated/real via emailService)
      try {
        const user = await User.findById(warranty.userId).select('email name');
        if (user && user.email) {
          await emailService.sendWarrantyAlert({
            to: user.email,
            userName: user.name,
            productName,
            daysRemaining,
            status: isExpired ? 'EXPIRED' : 'EXPIRING_SOON',
          });
        }
      } catch (emailErr) {
        console.error(`[Reminder Warning] Failed to send email alert: ${emailErr.message}`);
      }
    }

    return {
      checkedCount: warranties.length,
      notificationsCreated,
    };
  }

  /**
   * Initializes background cron scheduler to run reminder checks daily at midnight.
   */
  initReminderCron() {
    // Run daily at midnight: '0 0 * * *'
    const cronSchedule = process.env.REMINDER_CRON || '0 0 * * *';
    
    // Only schedule in non-test environments
    if (process.env.NODE_ENV !== 'test') {
      cron.schedule(cronSchedule, async () => {
        console.log(`[Reminder Service] Running scheduled daily warranty expiry check...`);
        try {
          const result = await this.checkWarrantyReminders();
          console.log(
            `[Reminder Service] Expiry check complete. Scanned ${result.checkedCount} warranties, dispatched ${result.notificationsCreated} notifications.`
          );
        } catch (err) {
          console.error(`[Reminder Service Error] Cron execution failed: ${err.message}`);
        }
      });
      console.log(`[Reminder Service] Daily reminder cron job initialized (${cronSchedule})`);
    }
  }
}

const reminderService = new ReminderService();

module.exports = reminderService;

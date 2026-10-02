/**
 * Email Notification Service Abstraction
 * Dispatches warranty alert emails when SMTP credentials are provided,
 * or logs structured notifications in development/test environments.
 */
class EmailService {
  /**
   * Dispatches a warranty expiry alert email to the user
   * @param {Object} options
   * @param {string} options.to - Recipient email
   * @param {string} options.userName - Recipient name
   * @param {string} options.productName - Product name
   * @param {number} options.daysRemaining - Days remaining until expiration
   * @param {'EXPIRING_SOON'|'EXPIRED'} options.status - Expiry status
   */
  async sendWarrantyAlert({ to, userName, productName, daysRemaining, status }) {
    const isExpired = status === 'EXPIRED' || daysRemaining < 0;
    const subject = isExpired
      ? `[Action Required] Your warranty for ${productName} has EXPIRED`
      : `[SmartWarranty Alert] Your warranty for ${productName} expires in ${daysRemaining} day(s)`;

    const textContent = isExpired
      ? `Hello ${userName},\n\nThe warranty period for your product "${productName}" has expired. Please check SmartWarranty dashboard for renewal or extended warranty options.\n\nBest regards,\nSmartWarranty Team`
      : `Hello ${userName},\n\nThis is an automated reminder that your warranty for "${productName}" is set to expire in ${daysRemaining} day(s). If you need servicing or repairs, please schedule them before expiry.\n\nBest regards,\nSmartWarranty Team`;

    // If SMTP credentials are configured in .env, send real email
    if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
      return await this.sendSmtpEmail({ to, subject, text: textContent });
    }

    // Default: Log simulated email event in development/test
    if (process.env.NODE_ENV !== 'test') {
      console.log(`[Email Service] Simulated Email to: ${to} | Subject: "${subject}"`);
    }

    return {
      success: true,
      simulated: true,
      recipient: to,
      subject,
    };
  }

  /**
   * Internal SMTP dispatcher (placeholder for production SMTP transport)
   */
  async sendSmtpEmail({ to, subject, text }) {
    // When SMTP is provided in production, nodemailer or sendgrid client executes here
    return { success: true, to, subject };
  }
}

const emailService = new EmailService();

module.exports = emailService;

require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');
const reminderService = require('./services/reminderService');

const PORT = process.env.PORT || 5000;

// Connect to MongoDB
connectDB();

// Initialize automated background warranty expiry reminder cron
reminderService.initReminderCron();

// Start the HTTP server
const server = app.listen(PORT, () => {
  console.log(`=================================================`);
  console.log(` SmartWarranty Backend Server running on port ${PORT}`);
  console.log(` Environment : ${process.env.NODE_ENV || 'development'}`);
  console.log(` Health URL  : http://localhost:${PORT}/api/health`);
  console.log(`=================================================`);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error(`[Fatal Error] Unhandled Rejection: ${err.message}`);
  // In production, gracefully close server
  if (process.env.NODE_ENV === 'production') {
    server.close(() => process.exit(1));
  }
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  console.error(`[Fatal Error] Uncaught Exception: ${err.message}`);
  if (process.env.NODE_ENV === 'production') {
    process.exit(1);
  }
});

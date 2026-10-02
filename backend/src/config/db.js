const mongoose = require('mongoose');

let memoryServerInstance = null;

/**
 * Connects to MongoDB database using Mongoose.
 * If local MongoDB (127.0.0.1:27017) is not running and in development mode,
 * automatically falls back to embedded in-memory MongoDB so developers
 * and frontend testers can register, login, and test immediately without blocking.
 */
const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/smartwarranty';

  mongoose.connection.on('connected', () => {
    console.log(`[Database] MongoDB connection established successfully.`);
  });

  mongoose.connection.on('error', (err) => {
    console.error(`[Database] MongoDB runtime error: ${err.message}`);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn(`[Database] MongoDB connection lost. Disconnected.`);
  });

  try {
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 2500, // Quick timeout if local server is down
    });

    console.log(`[Database] MongoDB Connected: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (error) {
    console.warn(`[Database] Could not connect to primary MongoDB (${mongoUri}): ${error.message}`);

    // If in development mode, auto-fallback to embedded MongoMemoryServer
    if (process.env.NODE_ENV !== 'production') {
      try {
        console.log(`[Database] Starting embedded in-memory MongoDB for local development...`);
        const { MongoMemoryServer } = require('mongodb-memory-server');
        memoryServerInstance = await MongoMemoryServer.create();
        const inMemoryUri = memoryServerInstance.getUri();
        const conn = await mongoose.connect(inMemoryUri);
        console.log(`[Database] ✅ Connected to embedded In-Memory MongoDB: ${inMemoryUri}`);
        console.log(`[Database Note] To use a persistent database, start local MongoDB service or set MONGO_URI in backend/.env to MongoDB Atlas.`);
        return conn;
      } catch (memErr) {
        console.error(`[Database Error] In-memory MongoDB startup failed: ${memErr.message}`);
      }
    }

    if (process.env.NODE_ENV === 'production') {
      process.exit(1);
    }
  }
};

module.exports = connectDB;

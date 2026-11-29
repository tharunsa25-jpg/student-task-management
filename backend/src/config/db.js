const mongoose = require('mongoose');

let memoryServer = null;
let dbConnectionInfo = {
  connected: false,
  mode: 'disconnected',
  host: null,
  name: null,
};

/**
 * Connects to MongoDB using MONGO_URI.
 * In test mode or when ALLOW_IN_MEMORY_FALLBACK=true and local MongoDB is unreachable,
 * starts an isolated mongodb-memory-server instance so local dev and CI tests work reliably.
 */
const connectDB = async () => {
  const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/student_task_devops';

  if (process.env.NODE_ENV === 'test') {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    const memUri = memoryServer.getUri();
    const conn = await mongoose.connect(memUri);
    dbConnectionInfo = {
      connected: true,
      mode: 'mongodb-memory-server (test)',
      host: conn.connection.host,
      name: conn.connection.name,
    };
    return conn;
  }

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 3000,
    });
    dbConnectionInfo = {
      connected: true,
      mode: 'mongodb',
      host: conn.connection.host,
      name: conn.connection.name,
    };
    console.log(`MongoDB Connected: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (err) {
    if (process.env.ALLOW_IN_MEMORY_FALLBACK === 'true') {
      console.warn(`Local MongoDB unavailable (${err.message}). Starting mongodb-memory-server fallback for local development...`);
      const { MongoMemoryServer } = require('mongodb-memory-server');
      memoryServer = await MongoMemoryServer.create();
      const memUri = memoryServer.getUri();
      const conn = await mongoose.connect(memUri);
      dbConnectionInfo = {
        connected: true,
        mode: 'mongodb-memory-server (dev-fallback)',
        host: conn.connection.host,
        name: conn.connection.name,
      };
      console.log(`In-Memory MongoDB Connected: ${conn.connection.host}/${conn.connection.name}`);
      return conn;
    }
    throw err;
  }
};

const disconnectDB = async () => {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
  dbConnectionInfo = {
    connected: false,
    mode: 'disconnected',
    host: null,
    name: null,
  };
};

const getDBInfo = () => ({
  ...dbConnectionInfo,
  readyState: mongoose.connection.readyState,
});

module.exports = { connectDB, disconnectDB, getDBInfo };

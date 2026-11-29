const mongoose = require('mongoose');
const { getDBInfo } = require('../config/db');

let lastSuccessfulConnection = null;

const getDatabaseMetrics = async () => {
  const baseInfo = getDBInfo();
  const readyState = mongoose.connection.readyState;

  if (readyState !== 1 || !mongoose.connection.db) {
    return {
      ...baseInfo,
      status: 'DISCONNECTED',
      healthy: false,
      responseTimeMs: null,
      collectionCount: 0,
      documentCount: 0,
      collections: [],
      lastSuccessfulConnection,
    };
  }

  const start = process.hrtime.bigint();
  try {
    await mongoose.connection.db.admin().ping();
    const latencyMs = Number(process.hrtime.bigint() - start) / 1e6;

    const collectionsList = await mongoose.connection.db.listCollections().toArray();
    const collectionStats = [];
    let totalDocuments = 0;

    for (const col of collectionsList) {
      const count = await mongoose.connection.db.collection(col.name).countDocuments();
      totalDocuments += count;
      collectionStats.push({ name: col.name, documents: count });
    }

    lastSuccessfulConnection = new Date().toISOString();

    return {
      ...baseInfo,
      status: 'CONNECTED',
      healthy: true,
      responseTimeMs: Number(latencyMs.toFixed(2)),
      collectionCount: collectionsList.length,
      documentCount: totalDocuments,
      collections: collectionStats,
      lastSuccessfulConnection,
    };
  } catch (error) {
    return {
      ...baseInfo,
      status: 'ERROR',
      healthy: false,
      error: error.message,
      responseTimeMs: null,
      collectionCount: 0,
      documentCount: 0,
      collections: [],
      lastSuccessfulConnection,
    };
  }
};

module.exports = { getDatabaseMetrics };

require('dotenv').config();
const http = require('http');
const app = require('./app');
const { connectDB } = require('./config/db');
const { seedPrivilegedAccounts } = require('./config/seed');
const { addLog } = require('./services/logService');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();
    addLog('SUCCESS', 'DB', 'MongoDB connection established');

    await seedPrivilegedAccounts();

    const server = http.createServer(app);
    server.listen(PORT, '0.0.0.0', () => {
      addLog('SUCCESS', 'SYSTEM', `TaskFlow API server started in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
      console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on http://localhost:${PORT}`);
    });
  } catch (error) {
    addLog('ERROR', 'SYSTEM', `Server startup failed: ${error.message}`);
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

startServer();

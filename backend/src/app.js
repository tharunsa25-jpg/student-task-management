const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');
const { addLog } = require('./services/logService');

const authRoutes = require('./routes/authRoutes');
const taskRoutes = require('./routes/taskRoutes');
const facultyRoutes = require('./routes/facultyRoutes');
const monitoringRoutes = require('./routes/monitoringRoutes');
const reportRoutes = require('./routes/reportRoutes');

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',').map((s) => s.trim()) : '*',
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Sanitized real-time HTTP request logger for DevOps Command Center
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    // Skip SSE stream and high-frequency polling noise if desired, or log cleanly
    if (req.originalUrl.startsWith('/api/monitoring/stream')) return;
    const ms = Date.now() - start;
    const level = res.statusCode >= 500 ? 'ERROR' : res.statusCode >= 400 ? 'WARN' : 'INFO';
    const safeUrl = req.originalUrl.split('?')[0];
    addLog(level, 'HTTP', `${req.method} ${safeUrl} -> ${res.statusCode} (${ms}ms)`);
  });
  next();
});

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', apiLimiter);

app.get('/', (req, res) => {
  res.json({
    name: 'TaskFlow - Student Management & Real-Time DevOps Command Center API',
    version: process.env.APP_VERSION || '2.0.0',
    health: '/api/health',
  });
});

app.use('/api', monitoringRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api', facultyRoutes);
app.use('/api/reports', reportRoutes);

app.use(notFound);
app.use((err, req, res, next) => {
  addLog('ERROR', 'HTTP', `API Error on ${req.method} ${req.originalUrl.split('?')[0]}: ${err.message}`);
  errorHandler(err, req, res, next);
});

module.exports = app;

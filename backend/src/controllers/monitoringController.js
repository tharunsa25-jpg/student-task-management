const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const { promisify } = require('util');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { getSystemMetrics } = require('../services/systemMonitor');
const { getJenkinsStatus } = require('../services/jenkinsService');
const { getDockerStatus, controlContainer } = require('../services/dockerService');
const { getDatabaseMetrics } = require('../services/databaseMonitor');
const { getLogs, logEmitter, addLog } = require('../services/logService');
const { evaluateAlerts, getAlerts, resolveAlertById } = require('../services/alertService');

const execFileAsync = promisify(execFile);
const SERVER_START_TIME = new Date().toISOString();

const getGitInfo = async () => {
  const envCommit = process.env.GIT_COMMIT || process.env.RENDER_GIT_COMMIT;
  const envBranch = process.env.GIT_BRANCH || process.env.RENDER_GIT_BRANCH;
  if (envCommit) {
    return { commit: envCommit.slice(0, 7), branch: envBranch || 'main' };
  }
  try {
    const cwd = path.resolve(__dirname, '../../..');
    const [{ stdout: commit }, { stdout: branch }] = await Promise.all([
      execFileAsync('git', ['rev-parse', '--short', 'HEAD'], { timeout: 1500, cwd }),
      execFileAsync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { timeout: 1500, cwd }),
    ]);
    return { commit: commit.trim() || 'N/A', branch: branch.trim() || 'main' };
  } catch {
    return { commit: 'N/A', branch: 'N/A' };
  }
};

const parseJunitTestReport = () => {
  const junitPath = path.resolve(__dirname, '../../test-results/junit.xml');
  if (!fs.existsSync(junitPath)) {
    return {
      available: false,
      message: 'No Jest JUnit report found yet. Run "npm run test:ci" in backend.',
      total: 0,
      passed: 0,
      failed: 0,
      skipped: 0,
      passPercentage: 0,
      durationSec: 0,
      lastRunAt: null,
      suites: [],
    };
  }

  try {
    const xml = fs.readFileSync(junitPath, 'utf-8');
    const stat = fs.statSync(junitPath);
    const rootMatch = xml.match(/<testsuites[^>]*tests="(\d+)"[^>]*failures="(\d+)"[^>]*errors="(\d+)"[^>]*time="([\d.]+)"/);
    const suiteRegex = /<testsuite\s+name="([^"]+)"[^>]*errors="(\d+)"[^>]*failures="(\d+)"[^>]*skipped="(\d+)"[^>]*time="([\d.]+)"[^>]*tests="(\d+)"/g;

    const suites = [];
    let match;
    while ((match = suiteRegex.exec(xml)) !== null) {
      const tests = Number(match[6]);
      const failures = Number(match[3]) + Number(match[2]);
      const skipped = Number(match[4]);
      suites.push({
        name: match[1],
        tests,
        passed: Math.max(0, tests - failures - skipped),
        failed: failures,
        skipped,
        durationSec: Number(match[5]),
      });
    }

    const total = rootMatch ? Number(rootMatch[1]) : suites.reduce((acc, s) => acc + s.tests, 0);
    const failures = rootMatch ? Number(rootMatch[2]) + Number(rootMatch[3]) : suites.reduce((acc, s) => acc + s.failed, 0);
    const skipped = suites.reduce((acc, s) => acc + s.skipped, 0);
    const passed = Math.max(0, total - failures - skipped);
    const durationSec = rootMatch ? Number(rootMatch[4]) : suites.reduce((acc, s) => acc + s.durationSec, 0);
    const passPercentage = total > 0 ? Math.round((passed / total) * 100) : 0;

    return {
      available: true,
      message: 'Loaded from backend/test-results/junit.xml',
      total,
      passed,
      failed: failures,
      skipped,
      passPercentage,
      durationSec: Number(durationSec.toFixed(2)),
      lastRunAt: stat.mtime.toISOString(),
      suites,
    };
  } catch (error) {
    return {
      available: false,
      message: `Failed to parse test report: ${error.message}`,
      total: 0,
      passed: 0,
      failed: 0,
      skipped: 0,
      passPercentage: 0,
      durationSec: 0,
      lastRunAt: null,
      suites: [],
    };
  }
};

// @desc    Public Application Health Check
// @route   GET /api/health
// @access  Public
const getHealth = async (req, res) => {
  const db = await getDatabaseMetrics();
  const mem = process.memoryUsage();
  res.json({
    success: true,
    status: db.healthy ? 'healthy' : 'degraded',
    service: 'taskflow-devops-backend',
    version: process.env.APP_VERSION || '1.0.0',
    environment: process.env.NODE_ENV || 'development',
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    startedAt: SERVER_START_TIME,
    database: db,
    memoryMB: {
      rss: Math.round(mem.rss / 1024 / 1024),
      heapUsed: Math.round(mem.heapUsed / 1024 / 1024),
    },
  });
};

// @desc    Full DevOps Command Center Snapshot
// @route   GET /api/monitoring/overview  (also /api/devops/status for backward compatibility)
// @access  ADMIN (or authenticated user on legacy /devops/status)
const getMonitoringOverview = async (req, res) => {
  const [system, jenkins, docker, database, git] = await Promise.all([
    getSystemMetrics(),
    getJenkinsStatus(),
    getDockerStatus(),
    getDatabaseMetrics(),
    getGitInfo(),
  ]);

  const tests = parseJunitTestReport();
  const alerts = evaluateAlerts({ system, database, jenkins, docker });

  // Build real deployment timeline from Jenkins builds + current runtime
  const timeline = [];
  if (jenkins.connected && Array.isArray(jenkins.builds)) {
    jenkins.builds.slice(0, 8).forEach((b) => {
      timeline.push({
        id: `jenkins-${b.number}`,
        commitId: git.commit,
        branch: git.branch,
        timestamp: new Date(b.timestamp).toISOString(),
        buildNumber: b.number,
        version: `1.0.${b.number}`,
        result: b.building ? 'BUILDING' : b.result || 'UNKNOWN',
        durationSec: Math.round((b.duration || 0) / 1000),
        source: 'Jenkins',
      });
    });
  } else {
    timeline.push({
      id: 'runtime-current',
      commitId: git.commit,
      branch: git.branch,
      timestamp: process.env.DEPLOYED_AT || SERVER_START_TIME,
      buildNumber: null,
      version: process.env.APP_VERSION || '1.0.0',
      result: database.healthy ? 'RUNNING' : 'DEGRADED',
      durationSec: 0,
      source: 'Active Runtime',
    });
  }

  res.json({
    success: true,
    timestamp: new Date().toISOString(),
    application: {
      status: database.healthy ? 'healthy' : 'degraded',
      version: process.env.APP_VERSION || '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      nodeVersion: process.version,
      uptimeSeconds: Math.floor(process.uptime()),
      deployedAt: process.env.DEPLOYED_AT || SERVER_START_TIME,
      gitCommit: git.commit,
      gitBranch: git.branch,
      database,
    },
    system,
    database,
    jenkins,
    docker,
    tests,
    timeline,
    alerts: alerts.slice(0, 30),
  });
};

// @desc    Server-Sent Events stream pushing real OS metrics + live logs every 2 seconds
// @route   GET /api/monitoring/stream?token=<jwt>
// @access  ADMIN
const streamMonitoring = async (req, res) => {
  const token = req.query.token || (req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.split(' ')[1] : null);
  if (!token) {
    return res.status(401).json({ success: false, message: 'Token required for SSE stream' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_dev_secret');
    const user = await User.findById(decoded.id).select('role isActive');
    if (!user || user.role !== 'ADMIN' || user.isActive === false) {
      return res.status(403).json({ success: false, message: 'Admin privileges required for monitoring stream' });
    }
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid token' });
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const pushMetrics = async () => {
    try {
      const [system, database] = await Promise.all([getSystemMetrics(), getDatabaseMetrics()]);
      const alerts = evaluateAlerts({ system, database });
      res.write(`event: metrics\ndata: ${JSON.stringify({ system, database, activeAlerts: alerts.filter((a) => a.status === 'ACTIVE').length })}\n\n`);
    } catch {
      // ignore closed stream
    }
  };

  const onLog = (entry) => {
    res.write(`event: log\ndata: ${JSON.stringify(entry)}\n\n`);
  };

  logEmitter.on('log', onLog);
  await pushMetrics();
  const interval = setInterval(pushMetrics, 2000);

  req.on('close', () => {
    clearInterval(interval);
    logEmitter.off('log', onLog);
  });
};

const getApplicationLogs = (req, res) => {
  const { level, source, search, limit } = req.query;
  res.json({ success: true, logs: getLogs({ level, source, search, limit }) });
};

const getAlertsList = (req, res) => {
  res.json({ success: true, alerts: getAlerts() });
};

const resolveAlert = (req, res, next) => {
  const updated = resolveAlertById(req.params.id);
  if (!updated) {
    res.status(404);
    return next(new Error('Alert not found'));
  }
  res.json({ success: true, alert: updated });
};

const handleDockerControl = async (req, res, next) => {
  try {
    const { id, action } = req.params;
    const result = await controlContainer(id, action);
    addLog('INFO', 'DOCKER', `Admin ${req.user.email} executed docker ${action} on ${id}`);
    res.json(result);
  } catch (error) {
    res.status(400);
    next(error);
  }
};

module.exports = {
  getHealth,
  getMonitoringOverview,
  streamMonitoring,
  getApplicationLogs,
  getAlertsList,
  resolveAlert,
  handleDockerControl,
};

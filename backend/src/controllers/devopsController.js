const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const { promisify } = require('util');
const { getDBInfo } = require('../config/db');

const execFileAsync = promisify(execFile);
const SERVER_START_TIME = new Date().toISOString();

const getGitCommit = async () => {
  if (process.env.GIT_COMMIT) return process.env.GIT_COMMIT;
  try {
    const { stdout } = await execFileAsync('git', ['rev-parse', '--short', 'HEAD'], {
      timeout: 1500,
      cwd: path.resolve(__dirname, '../../..'),
    });
    return stdout.trim() || 'unknown';
  } catch {
    return 'not-in-git-or-unavailable';
  }
};

const fetchJenkinsStatus = async () => {
  const jenkinsUrl = process.env.JENKINS_URL || 'http://localhost:8080';
  const jobName = process.env.JENKINS_JOB_NAME || 'student-task-devops';
  const apiUrl = `${jenkinsUrl.replace(/\/$/, '')}/job/${encodeURIComponent(jobName)}/api/json?tree=name,url,color,lastBuild[number,result,timestamp,duration,url],builds[number,result,timestamp,duration,url]{0,10}`;

  const headers = { Accept: 'application/json' };
  if (process.env.JENKINS_USER && process.env.JENKINS_API_TOKEN) {
    const creds = Buffer.from(`${process.env.JENKINS_USER}:${process.env.JENKINS_API_TOKEN}`).toString('base64');
    headers.Authorization = `Basic ${creds}`;
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2000);
    const response = await fetch(apiUrl, { headers, signal: controller.signal });
    clearTimeout(timeoutId);

    if (!response.ok) {
      return {
        connected: false,
        url: jenkinsUrl,
        jobName,
        status: `HTTP ${response.status}`,
        message: `Jenkins responded with HTTP ${response.status} (${response.statusText})`,
        latestBuild: null,
        builds: [],
        summary: { total: 0, successful: 0, failed: 0 },
      };
    }

    const data = await response.json();
    const builds = Array.isArray(data.builds) ? data.builds : [];
    const successful = builds.filter((b) => b.result === 'SUCCESS').length;
    const failed = builds.filter((b) => b.result === 'FAILURE').length;

    return {
      connected: true,
      url: jenkinsUrl,
      jobName: data.name || jobName,
      status: data.lastBuild?.result || (data.color?.includes('anime') ? 'BUILDING' : 'IDLE'),
      message: 'Connected to Jenkins REST API',
      latestBuild: data.lastBuild || null,
      builds,
      summary: {
        total: builds.length,
        successful,
        failed,
      },
    };
  } catch (error) {
    return {
      connected: false,
      url: jenkinsUrl,
      jobName,
      status: 'offline',
      message: error.name === 'AbortError'
        ? `Connection to Jenkins (${jenkinsUrl}) timed out`
        : `Jenkins unreachable at ${jenkinsUrl}: ${error.message}`,
      latestBuild: null,
      builds: [],
      summary: { total: 0, successful: 0, failed: 0 },
    };
  }
};

const fetchDockerStatus = async () => {
  try {
    const { stdout } = await execFileAsync(
      'docker',
      ['ps', '-a', '--format', '{{json .}}'],
      { timeout: 2000 }
    );
    const lines = stdout
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const containers = lines.map((line) => {
      const parsed = JSON.parse(line);
      return {
        id: parsed.ID,
        name: parsed.Names,
        image: parsed.Image,
        state: parsed.State,
        status: parsed.Status,
        ports: parsed.Ports,
      };
    });

    return {
      connected: true,
      status: 'running',
      message: `${containers.length} container(s) detected via Docker CLI`,
      containers,
    };
  } catch (error) {
    return {
      connected: false,
      status: 'unavailable',
      message: `Docker daemon/CLI not reachable: ${error.message}`,
      containers: [],
    };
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

    return {
      available: true,
      message: 'Loaded from backend/test-results/junit.xml',
      total,
      passed,
      failed: failures,
      skipped,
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
      durationSec: 0,
      lastRunAt: null,
      suites: [],
    };
  }
};

// @desc    Application health check endpoint
// @route   GET /api/health
// @access  Public
const getHealth = (req, res) => {
  const db = getDBInfo();
  const mem = process.memoryUsage();
  res.json({
    success: true,
    status: db.connected ? 'healthy' : 'degraded',
    service: 'student-task-devops-backend',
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

// @desc    Live DevOps monitoring aggregation (Jenkins, Docker, Jest, Deployment)
// @route   GET /api/devops/status
// @access  Private
const getDevOpsStatus = async (req, res) => {
  const [jenkins, docker, gitCommit] = await Promise.all([
    fetchJenkinsStatus(),
    fetchDockerStatus(),
    getGitCommit(),
  ]);

  const tests = parseJunitTestReport();
  const db = getDBInfo();

  res.json({
    success: true,
    timestamp: new Date().toISOString(),
    application: {
      status: db.connected ? 'healthy' : 'degraded',
      version: process.env.APP_VERSION || '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      nodeVersion: process.version,
      uptimeSeconds: Math.floor(process.uptime()),
      deployedAt: process.env.DEPLOYED_AT || SERVER_START_TIME,
      gitCommit,
      database: db,
    },
    jenkins,
    docker,
    tests,
  });
};

module.exports = {
  getHealth,
  getDevOpsStatus,
};

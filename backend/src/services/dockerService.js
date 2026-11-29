const { execFile } = require('child_process');
const { promisify } = require('util');

const execFileAsync = promisify(execFile);

/**
 * Queries real Docker Engine via CLI (never exposed directly to frontend).
 * Returns DISCONNECTED + actual error if Docker daemon is unavailable.
 */
const getDockerStatus = async () => {
  try {
    const { stdout: psOut } = await execFileAsync(
      'docker',
      ['ps', '-a', '--format', '{{json .}}'],
      { timeout: 2500 }
    );

    const psLines = psOut
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const statsMap = {};
    try {
      const { stdout: statsOut } = await execFileAsync(
        'docker',
        ['stats', '--no-stream', '--format', '{{json .}}'],
        { timeout: 3000 }
      );
      statsOut
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)
        .forEach((line) => {
          const parsed = JSON.parse(line);
          statsMap[parsed.Name] = parsed;
        });
    } catch {
      // No running containers or stats unavailable
    }

    const containers = psLines.map((line) => {
      const c = JSON.parse(line);
      const stat = statsMap[c.Names] || {};
      return {
        id: c.ID,
        name: c.Names,
        image: c.Image,
        state: c.State,
        status: c.Status,
        ports: c.Ports || 'N/A',
        cpuPercent: stat.CPUPerc || 'N/A',
        memUsage: stat.MemUsage || 'N/A',
        memPercent: stat.MemPerc || 'N/A',
        netIO: stat.NetIO || 'N/A',
        runningFor: c.RunningFor || 'N/A',
      };
    });

    const runningCount = containers.filter((c) => c.state === 'running').length;
    const stoppedCount = containers.length - runningCount;

    return {
      connected: true,
      status: 'CONNECTED',
      message: `${containers.length} container(s) detected (${runningCount} running, ${stoppedCount} stopped)`,
      summary: {
        total: containers.length,
        running: runningCount,
        stopped: stoppedCount,
      },
      containers,
    };
  } catch (error) {
    return {
      connected: false,
      status: 'DISCONNECTED',
      message: `Docker Engine unreachable: ${error.message}`,
      summary: { total: 0, running: 0, stopped: 0 },
      containers: [],
    };
  }
};

const controlContainer = async (containerId, action) => {
  const allowedActions = ['start', 'stop', 'restart'];
  if (!allowedActions.includes(action)) {
    throw new Error('Invalid container action. Allowed: start, stop, restart');
  }
  if (!/^[a-zA-Z0-9_.-]+$/.test(containerId)) {
    throw new Error('Invalid container ID or name');
  }
  const { stdout } = await execFileAsync('docker', [action, containerId], { timeout: 10000 });
  return { success: true, action, containerId, output: stdout.trim() };
};

module.exports = { getDockerStatus, controlContainer };

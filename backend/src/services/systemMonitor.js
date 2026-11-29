const os = require('os');
const si = require('systeminformation');

let lastSnapshot = null;

/**
 * Collects real operating system metrics using systeminformation & Node.js os.
 * Never generates random or simulated values.
 */
const getSystemMetrics = async () => {
  try {
    const [cpuLoad, mem, fsSize, netStats] = await Promise.all([
      si.currentLoad(),
      si.mem(),
      si.fsSize(),
      si.networkStats(),
    ]);

    const totalRamGB = Number((mem.total / 1024 ** 3).toFixed(2));
    const availableRamGB = Number((mem.available / 1024 ** 3).toFixed(2));
    const usedRamGB = Number(((mem.total - mem.available) / 1024 ** 3).toFixed(2));
    const ramPercent = mem.total > 0 ? Number((((mem.total - mem.available) / mem.total) * 100).toFixed(1)) : 0;

    // Aggregate primary filesystem or all filesystems
    const primaryDisk = Array.isArray(fsSize) && fsSize.length > 0 ? fsSize[0] : null;
    const diskTotalGB = primaryDisk ? Number((primaryDisk.size / 1024 ** 3).toFixed(2)) : 0;
    const diskUsedGB = primaryDisk ? Number((primaryDisk.used / 1024 ** 3).toFixed(2)) : 0;
    const diskPercent = primaryDisk ? Number((primaryDisk.use || 0).toFixed(1)) : 0;

    const primaryNet = Array.isArray(netStats) && netStats.length > 0
      ? netStats.reduce(
          (acc, n) => ({
            rxSec: acc.rxSec + (n.rx_sec || 0),
            txSec: acc.txSec + (n.tx_sec || 0),
          }),
          { rxSec: 0, txSec: 0 }
        )
      : { rxSec: 0, txSec: 0 };

    const snapshot = {
      monitoredHost: os.hostname(),
      platform: `${os.type()} ${os.release()} (${os.arch()})`,
      cpuCores: os.cpus().length,
      cpuPercent: Number((cpuLoad.currentLoad || 0).toFixed(1)),
      ramPercent,
      totalRamGB,
      usedRamGB,
      availableRamGB,
      diskPercent,
      diskUsedGB,
      diskTotalGB,
      networkDownloadKBps: Number((primaryNet.rxSec / 1024).toFixed(2)),
      networkUploadKBps: Number((primaryNet.txSec / 1024).toFixed(2)),
      osUptimeSeconds: Math.floor(os.uptime()),
      processUptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    };

    lastSnapshot = snapshot;
    return snapshot;
  } catch (error) {
    return (
      lastSnapshot || {
        monitoredHost: os.hostname(),
        platform: `${os.type()} ${os.release()} (${os.arch()})`,
        cpuCores: os.cpus().length,
        cpuPercent: null,
        ramPercent: null,
        totalRamGB: Number((os.totalmem() / 1024 ** 3).toFixed(2)),
        usedRamGB: null,
        availableRamGB: Number((os.freemem() / 1024 ** 3).toFixed(2)),
        diskPercent: null,
        diskUsedGB: null,
        diskTotalGB: null,
        networkDownloadKBps: null,
        networkUploadKBps: null,
        osUptimeSeconds: Math.floor(os.uptime()),
        processUptimeSeconds: Math.floor(process.uptime()),
        error: error.message,
        timestamp: new Date().toISOString(),
      }
    );
  }
};

module.exports = { getSystemMetrics };

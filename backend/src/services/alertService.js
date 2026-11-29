const alerts = [];

/**
 * Evaluates live telemetry and raises deduplicated incidents when thresholds are breached.
 * Auto-resolves active incidents when the service recovers.
 */
const syncAlert = (incidentKey, isTriggered, { severity, service, description }) => {
  const existingActive = alerts.find((a) => a.incidentKey === incidentKey && a.status === 'ACTIVE');

  if (isTriggered) {
    if (!existingActive) {
      alerts.unshift({
        id: `alt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        incidentKey,
        severity, // CRITICAL, WARNING, INFO
        service,
        description,
        status: 'ACTIVE',
        createdAt: new Date().toISOString(),
        resolvedAt: null,
      });
      if (alerts.length > 100) alerts.pop();
    }
  } else if (existingActive) {
    existingActive.status = 'RESOLVED';
    existingActive.resolvedAt = new Date().toISOString();
  }
};

const evaluateAlerts = ({ system, database, jenkins, docker }) => {
  if (system && typeof system.cpuPercent === 'number') {
    syncAlert('high-cpu', system.cpuPercent > 80, {
      severity: 'WARNING',
      service: 'Host CPU',
      description: `CPU utilization exceeded 80% (${system.cpuPercent}%)`,
    });
  }

  if (system && typeof system.ramPercent === 'number') {
    syncAlert('high-ram', system.ramPercent > 85, {
      severity: 'CRITICAL',
      service: 'Host Memory',
      description: `RAM utilization exceeded 85% (${system.ramPercent}%)`,
    });
  }

  if (database) {
    syncAlert('db-disconnected', !database.healthy, {
      severity: 'CRITICAL',
      service: 'MongoDB',
      description: `Database health check failed (${database.status})`,
    });
  }

  if (jenkins && jenkins.connected && jenkins.latestBuild) {
    syncAlert('jenkins-build-failed', jenkins.latestBuild.result === 'FAILURE', {
      severity: 'CRITICAL',
      service: 'Jenkins CI/CD',
      description: `Jenkins build #${jenkins.latestBuild.number} failed`,
    });
  }

  if (docker && docker.connected && docker.summary) {
    syncAlert('docker-container-stopped', docker.summary.stopped > 0, {
      severity: 'WARNING',
      service: 'Docker Engine',
      description: `${docker.summary.stopped} Docker container(s) are currently stopped`,
    });
  }

  return alerts;
};

const getAlerts = () => alerts;

const resolveAlertById = (id) => {
  const alert = alerts.find((a) => a.id === id);
  if (!alert) return null;
  alert.status = 'RESOLVED';
  alert.resolvedAt = new Date().toISOString();
  return alert;
};

module.exports = { evaluateAlerts, getAlerts, resolveAlertById };

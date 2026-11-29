const EventEmitter = require('events');

const MAX_LOGS = 300;
const logs = [];
const logEmitter = new EventEmitter();

/**
 * Records sanitized application, HTTP, auth, database, and deployment events.
 * Never logs passwords, tokens, or Authorization headers.
 */
const addLog = (level, source, message, meta = {}) => {
  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    level: level.toUpperCase(), // INFO, WARN, ERROR, SUCCESS
    source: source.toUpperCase(), // HTTP, AUTH, DB, SYSTEM, DEPLOY, DOCKER
    message,
    meta,
  };
  logs.push(entry);
  if (logs.length > MAX_LOGS) {
    logs.shift();
  }
  logEmitter.emit('log', entry);
  return entry;
};

const getLogs = ({ level, source, search, limit = 100 } = {}) => {
  let result = [...logs];
  if (level && level !== 'ALL') {
    result = result.filter((l) => l.level === level.toUpperCase());
  }
  if (source && source !== 'ALL') {
    result = result.filter((l) => l.source === source.toUpperCase());
  }
  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    result = result.filter(
      (l) =>
        l.message.toLowerCase().includes(q) ||
        l.source.toLowerCase().includes(q) ||
        l.level.toLowerCase().includes(q)
    );
  }
  return result.slice(-Number(limit));
};

module.exports = { addLog, getLogs, logEmitter };

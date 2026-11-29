import { useState, useEffect, useCallback, useRef } from 'react';
import {
  RefreshCw,
  Server,
  Box,
  GitBranch,
  FlaskConical,
  Database,
  Cpu,
  HardDrive,
  Wifi,
  WifiOff,
  Terminal,
  Bell,
  Play,
  Square,
  RotateCw,
  Pause,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import api from '../services/api';

const PIPELINE_STEPS = [
  'GitHub',
  'Checkout',
  'Install Dependencies',
  'Automated Tests',
  'Docker Build',
  'Deployment',
  'Health Check',
];

const DevOpsPage = () => {
  const [data, setData] = useState(null);
  const [liveSystem, setLiveSystem] = useState(null);
  const [history, setHistory] = useState([]);
  const [logs, setLogs] = useState([]);
  const [logSearch, setLogSearch] = useState('');
  const [logLevel, setLogLevel] = useState('ALL');
  const [logsPaused, setLogsPaused] = useState(false);
  const [sseConnected, setSseConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const logEndRef = useRef(null);
  const logsPausedRef = useRef(false);

  useEffect(() => {
    logsPausedRef.current = logsPaused;
  }, [logsPaused]);

  const fetchOverview = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    setError('');
    try {
      const [monRes, logsRes] = await Promise.all([
        api.get('/monitoring/overview'),
        api.get('/logs?limit=120'),
      ]);
      setData(monRes.data);
      setLiveSystem(monRes.data.system);
      setLogs(logsRes.data.logs || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load DevOps Command Center telemetry');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  // Real-time 2-second Server-Sent Events stream for OS metrics & live logs
  useEffect(() => {
    const token = localStorage.getItem('taskflow_token');
    if (!token) return;
    const base = import.meta.env.VITE_API_URL || '/api';
    const es = new EventSource(`${base}/monitoring/stream?token=${encodeURIComponent(token)}`);

    es.onopen = () => setSseConnected(true);
    es.onerror = () => setSseConnected(false);

    es.addEventListener('metrics', (e) => {
      try {
        const payload = JSON.parse(e.data);
        if (payload.system) {
          setLiveSystem(payload.system);
          setHistory((prev) => {
            const next = [
              ...prev,
              {
                time: new Date(payload.system.timestamp).toLocaleTimeString(),
                cpu: payload.system.cpuPercent ?? 0,
                ram: payload.system.ramPercent ?? 0,
              },
            ];
            return next.slice(-20);
          });
        }
      } catch {
        // ignore parse error
      }
    });

    es.addEventListener('log', (e) => {
      if (logsPausedRef.current) return;
      try {
        const entry = JSON.parse(e.data);
        setLogs((prev) => [...prev.slice(-199), entry]);
      } catch {
        // ignore
      }
    });

    return () => es.close();
  }, []);

  useEffect(() => {
    if (!logsPaused && logEndRef.current) {
      logEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, logsPaused]);

  const handleContainerAction = async (id, action) => {
    try {
      await api.post(`/docker/containers/${id}/${action}`);
      await fetchOverview(true);
    } catch (err) {
      setError(err.response?.data?.message || `Docker ${action} failed`);
    }
  };

  const handleResolveAlert = async (alertId) => {
    await api.patch(`/alerts/${alertId}/resolve`);
    await fetchOverview(true);
  };

  if (loading) {
    return (
      <div className="card" style={{ background: '#070c17', color: '#e2e8f0', borderColor: '#1e293b' }}>
        Initializing Real-Time DevOps Command Center...
      </div>
    );
  }

  const sys = liveSystem || data?.system || {};
  const appInfo = data?.application || {};
  const db = data?.database || {};
  const jenkins = data?.jenkins || {};
  const docker = data?.docker || {};
  const tests = data?.tests || {};
  const alerts = data?.alerts || [];
  const timeline = data?.timeline || [];

  const filteredLogs = logs.filter((l) => {
    if (logLevel !== 'ALL' && l.level !== logLevel) return false;
    if (logSearch.trim()) {
      const q = logSearch.toLowerCase();
      return (
        l.message.toLowerCase().includes(q) ||
        l.source.toLowerCase().includes(q) ||
        l.level.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const panelStyle = {
    background: '#0b1220',
    border: '1px solid #1e293b',
    color: '#e2e8f0',
  };

  return (
    <div
      style={{
        background: '#060a14',
        color: '#e2e8f0',
        padding: '20px',
        borderRadius: '16px',
        border: '1px solid #1e293b',
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '20px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#f8fafc' }}>
              Real-Time DevOps Command Center
            </h2>
            <span
              className="badge"
              style={{
                background: sseConnected ? 'rgba(34,197,94,0.18)' : 'rgba(239,68,68,0.18)',
                color: sseConnected ? '#22c55e' : '#ef4444',
              }}
            >
              {sseConnected ? '● LIVE SSE (2s)' : '○ STREAM OFFLINE'}
            </span>
          </div>
          <p style={{ color: '#94a3b8', fontSize: '0.84rem', marginTop: '4px' }}>
            Monitored Host: <strong style={{ color: '#38bdf8' }}>{sys.monitoredHost || 'N/A'}</strong> ·{' '}
            {sys.platform || 'Unknown OS'} · Version v{appInfo.version} ({appInfo.gitCommit} / {appInfo.gitBranch})
          </p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => fetchOverview(true)} disabled={refreshing}>
          <RefreshCw size={15} /> {refreshing ? 'Refreshing...' : 'Refresh All'}
        </button>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {/* Top Live OS & Service KPIs */}
      <div className="stats-grid">
        <div className="card stat-card" style={panelStyle}>
          <div>
            <div className="stat-label" style={{ color: '#94a3b8' }}>CPU Utilization</div>
            <div className="stat-value" style={{ color: (sys.cpuPercent || 0) > 80 ? '#ef4444' : '#22c55e' }}>
              {sys.cpuPercent !== null && sys.cpuPercent !== undefined ? `${sys.cpuPercent}%` : 'N/A'}
            </div>
            <div style={{ fontSize: '0.74rem', color: '#64748b' }}>{sys.cpuCores || 0} Logical Cores</div>
          </div>
          <div className="stat-icon" style={{ background: 'rgba(34,197,94,0.15)', color: '#22c55e' }}>
            <Cpu size={22} />
          </div>
        </div>

        <div className="card stat-card" style={panelStyle}>
          <div>
            <div className="stat-label" style={{ color: '#94a3b8' }}>RAM Utilization</div>
            <div className="stat-value" style={{ color: (sys.ramPercent || 0) > 85 ? '#ef4444' : '#38bdf8' }}>
              {sys.ramPercent !== null && sys.ramPercent !== undefined ? `${sys.ramPercent}%` : 'N/A'}
            </div>
            <div style={{ fontSize: '0.74rem', color: '#64748b' }}>
              {sys.usedRamGB ?? 'N/A'} / {sys.totalRamGB ?? 'N/A'} GB (Free: {sys.availableRamGB ?? 'N/A'} GB)
            </div>
          </div>
          <div className="stat-icon" style={{ background: 'rgba(56,189,248,0.15)', color: '#38bdf8' }}>
            <Server size={22} />
          </div>
        </div>

        <div className="card stat-card" style={panelStyle}>
          <div>
            <div className="stat-label" style={{ color: '#94a3b8' }}>Disk & Network</div>
            <div className="stat-value" style={{ color: '#a855f7', fontSize: '1.35rem' }}>
              {sys.diskPercent !== null && sys.diskPercent !== undefined ? `${sys.diskPercent}% Disk` : 'N/A'}
            </div>
            <div style={{ fontSize: '0.74rem', color: '#64748b' }}>
              ↓ {sys.networkDownloadKBps ?? 0} KB/s · ↑ {sys.networkUploadKBps ?? 0} KB/s
            </div>
          </div>
          <div className="stat-icon" style={{ background: 'rgba(168,85,247,0.15)', color: '#a855f7' }}>
            <HardDrive size={22} />
          </div>
        </div>

        <div className="card stat-card" style={panelStyle}>
          <div>
            <div className="stat-label" style={{ color: '#94a3b8' }}>MongoDB Health</div>
            <div className="stat-value" style={{ color: db.healthy ? '#22c55e' : '#ef4444', fontSize: '1.3rem' }}>
              {db.status || 'DISCONNECTED'}
            </div>
            <div style={{ fontSize: '0.74rem', color: '#64748b' }}>
              {db.name || 'N/A'} · {db.responseTimeMs !== null ? `${db.responseTimeMs}ms` : 'N/A'} · {db.collectionCount} cols / {db.documentCount} docs
            </div>
          </div>
          <div className="stat-icon" style={{ background: 'rgba(245,158,11,0.15)', color: '#f59e0b' }}>
            <Database size={22} />
          </div>
        </div>
      </div>

      {/* Real-time OS Telemetry Chart + Alerts */}
      <div className="charts-grid">
        <div className="card" style={panelStyle}>
          <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '12px', color: '#f8fafc' }}>
            Live Host CPU & RAM Telemetry (2s Interval)
          </h3>
          <div style={{ width: '100%', height: 220 }}>
            <ResponsiveContainer>
              <AreaChart data={history}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="time" stroke="#64748b" fontSize={11} />
                <YAxis domain={[0, 100]} stroke="#64748b" />
                <Tooltip contentStyle={{ background: '#0f172a', borderColor: '#334155', color: '#f8fafc' }} />
                <Area type="monotone" dataKey="cpu" stroke="#22c55e" fill="rgba(34,197,94,0.2)" name="CPU %" />
                <Area type="monotone" dataKey="ram" stroke="#38bdf8" fill="rgba(56,189,248,0.2)" name="RAM %" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card" style={panelStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Bell size={17} style={{ color: '#f59e0b' }} /> Incident & Alert Center
            </h3>
            <span className="badge" style={{ background: '#1e293b', color: '#cbd5e1' }}>
              {alerts.filter((a) => a.status === 'ACTIVE').length} Active
            </span>
          </div>
          {alerts.length === 0 ? (
            <p style={{ color: '#22c55e', fontSize: '0.88rem' }}>
              All monitored thresholds nominal (CPU &le; 80%, RAM &le; 85%, DB healthy).
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '210px', overflowY: 'auto' }}>
              {alerts.map((a) => (
                <div
                  key={a.id}
                  style={{
                    padding: '10px 12px',
                    borderRadius: '8px',
                    background: '#070c17',
                    border: `1px solid ${a.status === 'ACTIVE' ? '#ef4444' : '#1e293b'}`,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '10px',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '0.82rem', fontWeight: 700, color: a.status === 'ACTIVE' ? '#f87171' : '#94a3b8' }}>
                      [{a.severity}] {a.service} — {a.status}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#cbd5e1' }}>{a.description}</div>
                  </div>
                  {a.status === 'ACTIVE' && (
                    <button className="btn btn-secondary btn-sm" onClick={() => handleResolveAlert(a.id)}>
                      Resolve
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Animated Jenkins CI/CD Pipeline */}
      <div className="card" style={{ ...panelStyle, marginBottom: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '16px' }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <GitBranch size={18} style={{ color: '#38bdf8' }} /> Jenkins CI/CD Pipeline ({jenkins.jobName})
          </h3>
          <span
            className="badge"
            style={{
              background: jenkins.connected ? 'rgba(34,197,94,0.18)' : 'rgba(239,68,68,0.18)',
              color: jenkins.connected ? '#22c55e' : '#ef4444',
            }}
          >
            {jenkins.connected ? <><Wifi size={13} /> {jenkins.status}</> : <><WifiOff size={13} /> DISCONNECTED</>}
          </span>
        </div>

        {/* Pipeline Stage Flow */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflowX: 'auto', paddingBottom: '10px', marginBottom: '14px' }}>
          {PIPELINE_STEPS.map((step, idx) => {
            const matchedStage = jenkins.stages?.[idx];
            const stageColor = !jenkins.connected
              ? '#475569'
              : matchedStage?.status === 'SUCCESS'
              ? '#22c55e'
              : matchedStage?.status === 'FAILED'
              ? '#ef4444'
              : '#38bdf8';
            return (
              <div key={step} style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                <div
                  style={{
                    padding: '8px 12px',
                    borderRadius: '10px',
                    background: '#070c17',
                    border: `1px solid ${stageColor}`,
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    color: '#f8fafc',
                  }}
                >
                  {step}
                </div>
                {idx < PIPELINE_STEPS.length - 1 && <span style={{ color: '#64748b' }}>→</span>}
              </div>
            );
          })}
        </div>

        {!jenkins.connected ? (
          <div style={{ fontSize: '0.84rem', color: '#f59e0b' }}>
            {jenkins.message}
          </div>
        ) : (
          <div style={{ fontSize: '0.84rem', color: '#cbd5e1' }}>
            Latest Build: #{jenkins.latestBuild?.number ?? 'N/A'} | Success Rate: {jenkins.summary?.successRate}% | Avg Duration: {jenkins.summary?.avgDurationSec}s
          </div>
        )}
      </div>

      {/* Docker Engine & Jest Test Analytics */}
      <div className="charts-grid">
        <div className="card" style={panelStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <h3 style={{ fontSize: '1.02rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Box size={18} style={{ color: '#38bdf8' }} /> Docker Engine Containers
            </h3>
            <span
              className="badge"
              style={{
                background: docker.connected ? 'rgba(34,197,94,0.18)' : 'rgba(239,68,68,0.18)',
                color: docker.connected ? '#22c55e' : '#ef4444',
              }}
            >
              {docker.status || 'DISCONNECTED'}
            </span>
          </div>

          {!docker.connected ? (
            <p style={{ color: '#f59e0b', fontSize: '0.85rem' }}>{docker.message}</p>
          ) : docker.containers.length === 0 ? (
            <p style={{ color: '#94a3b8', fontSize: '0.85rem' }}>Docker connected, 0 containers found.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>State</th>
                    <th>CPU / Mem</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {docker.containers.map((c) => (
                    <tr key={c.id}>
                      <td style={{ fontWeight: 600 }}>{c.name}<div style={{ fontSize: '0.72rem', color: '#64748b' }}>{c.image}</div></td>
                      <td>
                        <span className="badge" style={{ background: c.state === 'running' ? 'rgba(34,197,94,0.18)' : 'rgba(239,68,68,0.18)', color: c.state === 'running' ? '#22c55e' : '#ef4444' }}>
                          {c.state}
                        </span>
                      </td>
                      <td style={{ fontSize: '0.78rem' }}>{c.cpuPercent} / {c.memUsage}</td>
                      <td style={{ display: 'flex', gap: '4px' }}>
                        <button className="btn btn-secondary btn-sm" onClick={() => handleContainerAction(c.id, 'restart')} title="Restart"><RotateCw size={13} /></button>
                        {c.state === 'running' ? (
                          <button className="btn btn-danger btn-sm" onClick={() => handleContainerAction(c.id, 'stop')} title="Stop"><Square size={13} /></button>
                        ) : (
                          <button className="btn btn-primary btn-sm" onClick={() => handleContainerAction(c.id, 'start')} title="Start"><Play size={13} /></button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card" style={panelStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <h3 style={{ fontSize: '1.02rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <FlaskConical size={18} style={{ color: '#a855f7' }} /> Automated Test Suite (Jest)
            </h3>
            {tests.available && (
              <span className="badge" style={{ background: tests.failed === 0 ? 'rgba(34,197,94,0.18)' : 'rgba(239,68,68,0.18)', color: tests.failed === 0 ? '#22c55e' : '#ef4444' }}>
                {tests.failed === 0 ? <><CheckCircle2 size={13} /> {tests.passPercentage}% Pass</> : <><XCircle size={13} /> {tests.failed} Failed</>}
              </span>
            )}
          </div>
          {!tests.available ? (
            <p style={{ color: '#f59e0b', fontSize: '0.85rem' }}>{tests.message}</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Suite</th>
                    <th>Passed</th>
                    <th>Failed</th>
                    <th>Time</th>
                  </tr>
                </thead>
                <tbody>
                  {tests.suites.map((s) => (
                    <tr key={s.name}>
                      <td style={{ fontWeight: 600 }}>{s.name}</td>
                      <td style={{ color: '#22c55e', fontWeight: 700 }}>{s.passed}</td>
                      <td style={{ color: s.failed > 0 ? '#ef4444' : '#64748b' }}>{s.failed}</td>
                      <td>{s.durationSec}s</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Live Application Log Terminal */}
      <div className="card" style={{ ...panelStyle, marginBottom: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
          <h3 style={{ fontSize: '1.02rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Terminal size={18} style={{ color: '#22c55e' }} /> Live Application Logs
          </h3>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <input
              type="text"
              className="form-input"
              style={{ width: '200px', padding: '6px 10px', background: '#070c17', borderColor: '#334155', color: '#f8fafc' }}
              placeholder="Search logs..."
              value={logSearch}
              onChange={(e) => setLogSearch(e.target.value)}
            />
            <select
              className="form-select"
              style={{ width: '120px', padding: '6px 10px', background: '#070c17', borderColor: '#334155', color: '#f8fafc' }}
              value={logLevel}
              onChange={(e) => setLogLevel(e.target.value)}
            >
              <option value="ALL">ALL</option>
              <option value="INFO">INFO</option>
              <option value="SUCCESS">SUCCESS</option>
              <option value="WARN">WARN</option>
              <option value="ERROR">ERROR</option>
            </select>
            <button className="btn btn-secondary btn-sm" onClick={() => setLogsPaused(!logsPaused)}>
              {logsPaused ? <><Play size={14} /> Resume</> : <><Pause size={14} /> Pause</>}
            </button>
          </div>
        </div>

        <div
          style={{
            background: '#03060c',
            border: '1px solid #1e293b',
            borderRadius: '10px',
            padding: '12px',
            height: '230px',
            overflowY: 'auto',
            fontFamily: 'Consolas, Monaco, monospace',
            fontSize: '0.78rem',
          }}
        >
          {filteredLogs.length === 0 ? (
            <div style={{ color: '#64748b' }}>No matching logs...</div>
          ) : (
            filteredLogs.map((l) => {
              const color = l.level === 'ERROR' ? '#ef4444' : l.level === 'WARN' ? '#f59e0b' : l.level === 'SUCCESS' ? '#22c55e' : '#38bdf8';
              return (
                <div key={l.id} style={{ marginBottom: '4px', lineHeight: 1.4 }}>
                  <span style={{ color: '#64748b' }}>[{new Date(l.timestamp).toLocaleTimeString()}]</span>{' '}
                  <span style={{ color, fontWeight: 700 }}>[{l.level}]</span>{' '}
                  <span style={{ color: '#a855f7' }}>[{l.source}]</span>{' '}
                  <span style={{ color: '#e2e8f0' }}>{l.message}</span>
                </div>
              );
            })
          )}
          <div ref={logEndRef} />
        </div>
      </div>

      {/* Deployment Timeline */}
      <div className="card" style={panelStyle}>
        <h3 style={{ fontSize: '1.02rem', fontWeight: 700, marginBottom: '12px' }}>Deployment Activity Timeline</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Source</th>
                <th>Commit</th>
                <th>Branch</th>
                <th>Version</th>
                <th>Result</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {timeline.map((t) => (
                <tr key={t.id}>
                  <td>{t.source}</td>
                  <td style={{ fontFamily: 'monospace', color: '#38bdf8' }}>{t.commitId}</td>
                  <td>{t.branch}</td>
                  <td>v{t.version}</td>
                  <td><span className="badge badge-completed">{t.result}</span></td>
                  <td>{new Date(t.timestamp).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default DevOpsPage;

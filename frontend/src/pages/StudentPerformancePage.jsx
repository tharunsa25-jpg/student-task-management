import { useState, useEffect } from 'react';
import { Award, CheckCircle2, Clock, AlertTriangle, Download } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const StudentPerformancePage = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get('/performance/me');
        setData(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const downloadReport = async (format) => {
    const res = await api.get(`/reports/student/${user.id}?format=${format}`, {
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `my-performance-report.${format}`);
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  if (loading) return <div className="card">Calculating performance metrics...</div>;

  const perf = data?.performance || {};
  const stats = perf.stats || {};

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '22px' }}>
        <div>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 800 }}>My Academic Performance</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
            Real-time metrics calculated from your MongoDB task & submission records
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="btn btn-secondary btn-sm" onClick={() => downloadReport('csv')}>
            <Download size={15} /> Export CSV
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => downloadReport('pdf')}>
            <Download size={15} /> Export PDF
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <div className="card stat-card">
          <div>
            <div className="stat-label">Performance Score</div>
            <div className="stat-value">{perf.performanceScore || 0}/100</div>
          </div>
          <div className="stat-icon" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
            <Award size={22} />
          </div>
        </div>
        <div className="card stat-card">
          <div>
            <div className="stat-label">Completion Rate</div>
            <div className="stat-value">{perf.completionPercentage || 0}%</div>
          </div>
          <div className="stat-icon" style={{ background: 'var(--success-soft)', color: 'var(--success)' }}>
            <CheckCircle2 size={22} />
          </div>
        </div>
        <div className="card stat-card">
          <div>
            <div className="stat-label">On-Time Rate</div>
            <div className="stat-value">{perf.onTimeRate || 0}%</div>
          </div>
          <div className="stat-icon" style={{ background: 'var(--info-soft)', color: 'var(--info)' }}>
            <Clock size={22} />
          </div>
        </div>
        <div className="card stat-card">
          <div>
            <div className="stat-label">Overdue Tasks</div>
            <div className="stat-value" style={{ color: perf.overdueTasks > 0 ? 'var(--danger)' : 'inherit' }}>
              {perf.overdueTasks || 0}
            </div>
          </div>
          <div className="stat-icon" style={{ background: 'var(--danger-soft)', color: 'var(--danger)' }}>
            <AlertTriangle size={22} />
          </div>
        </div>
      </div>

      <div className="charts-grid">
        <div className="card">
          <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '14px' }}>Weekly Performance</h3>
          <div style={{ width: '100%', height: 220 }}>
            <ResponsiveContainer>
              <BarChart data={stats.weeklyProductivity || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                <XAxis dataKey="label" stroke="var(--text-muted)" />
                <YAxis allowDecimals={false} stroke="var(--text-muted)" />
                <Tooltip />
                <Bar dataKey="completed" fill="#10b981" radius={[6, 6, 0, 0]} name="Completed" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '14px' }}>Monthly Performance</h3>
          <div style={{ width: '100%', height: 220 }}>
            <ResponsiveContainer>
              <BarChart data={stats.monthlyProductivity || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                <XAxis dataKey="label" stroke="var(--text-muted)" />
                <YAxis allowDecimals={false} stroke="var(--text-muted)" />
                <Tooltip />
                <Bar dataKey="completed" fill="#6366f1" radius={[6, 6, 0, 0]} name="Completed" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentPerformancePage;

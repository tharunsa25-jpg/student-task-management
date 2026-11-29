import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Trophy } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
} from 'recharts';
import api from '../services/api';

const ClassAnalyticsPage = ({ defaultView = 'analytics' }) => {
  const [analytics, setAnalytics] = useState(null);
  const [department, setDepartment] = useState('All');
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const params = department !== 'All' ? `?department=${encodeURIComponent(department)}` : '';
      const res = await api.get(`/performance/analytics${params}`);
      setAnalytics(res.data.analytics);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [department]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  if (loading) return <div className="card">Computing class analytics from MongoDB...</div>;

  const leaderboard = analytics?.leaderboard || [];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '20px' }}>
        <div>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 800 }}>
            {defaultView === 'leaderboard' ? 'Student Performance Leaderboard' : 'Class Performance Analytics'}
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
            Ranked transparently by Completion Rate (50%), On-Time Rate (30%), and Consistency (20%)
          </p>
        </div>
        <select className="form-select" style={{ width: '220px' }} value={department} onChange={(e) => setDepartment(e.target.value)}>
          <option value="All">All Departments</option>
          <option value="Computer Science">Computer Science</option>
          <option value="Information Technology">Information Technology</option>
          <option value="Electronics">Electronics</option>
        </select>
      </div>

      {defaultView !== 'leaderboard' && (
        <div className="charts-grid">
          <div className="card">
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '12px' }}>Student-Wise Completion %</h3>
            <div style={{ width: '100%', height: 240 }}>
              <ResponsiveContainer>
                <BarChart data={analytics?.studentWise || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                  <XAxis dataKey="name" stroke="var(--text-muted)" />
                  <YAxis domain={[0, 100]} stroke="var(--text-muted)" />
                  <Tooltip />
                  <Bar dataKey="completionPercentage" fill="#6366f1" radius={[6, 6, 0, 0]} name="Completion %" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card">
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '12px' }}>Weekly Class Activity</h3>
            <div style={{ width: '100%', height: 240 }}>
              <ResponsiveContainer>
                <AreaChart data={analytics?.weeklyClassPerformance || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                  <XAxis dataKey="label" stroke="var(--text-muted)" />
                  <YAxis allowDecimals={false} stroke="var(--text-muted)" />
                  <Tooltip />
                  <Area type="monotone" dataKey="completed" stroke="#10b981" fill="rgba(16,185,129,0.2)" name="Completed" />
                  <Area type="monotone" dataKey="created" stroke="#0ea5e9" fill="rgba(14,165,233,0.15)" name="Assigned/Created" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Trophy size={18} style={{ color: 'var(--warning)' }} /> Class Leaderboard
        </h3>
        {leaderboard.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No student records available.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Student</th>
                  <th>Completed / Total</th>
                  <th>Completion %</th>
                  <th>On-Time %</th>
                  <th>Consistency</th>
                  <th>Overall Score</th>
                </tr>
              </thead>
              <tbody>
                {leaderboard.map((s) => (
                  <tr key={s.id}>
                    <td style={{ fontWeight: 800 }}>#{s.rank}</td>
                    <td>
                      <Link to={`/faculty/students/${s.id}`} style={{ color: 'var(--accent)', fontWeight: 700 }}>
                        {s.name}
                      </Link>
                    </td>
                    <td>{s.completedTasks} / {s.totalTasks}</td>
                    <td>{s.completionPercentage}%</td>
                    <td>{s.onTimeRate}%</td>
                    <td>{s.consistencyScore}</td>
                    <td>
                      <span className="badge badge-completed">{s.performanceScore} / 100</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default ClassAnalyticsPage;

import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Download, Award, CheckCircle2, Clock, AlertTriangle } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import api from '../services/api';

const StudentDetailPage = () => {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get(`/performance/student/${id}`);
        setData(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const downloadReport = async (format) => {
    const res = await api.get(`/reports/student/${id}?format=${format}`, { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `student-${id}-report.${format}`);
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  if (loading) return <div className="card">Loading student performance profile...</div>;
  if (!data?.student) return <div className="card">Student not found.</div>;

  const { student, performance, tasks } = data;
  const stats = performance?.stats || {};

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Link to="/faculty/students" className="btn btn-secondary btn-sm">
            <ArrowLeft size={16} /> Back
          </Link>
          <div>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 800 }}>{student.name}</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.86rem' }}>
              {student.studentId || 'No ID'} · {student.email} · {student.department} ({student.semester})
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="btn btn-secondary btn-sm" onClick={() => downloadReport('csv')}>
            <Download size={15} /> CSV
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => downloadReport('pdf')}>
            <Download size={15} /> PDF Report
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <div className="card stat-card">
          <div>
            <div className="stat-label">Overall Score</div>
            <div className="stat-value">{performance.performanceScore}/100</div>
          </div>
          <div className="stat-icon" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}><Award size={22} /></div>
        </div>
        <div className="card stat-card">
          <div>
            <div className="stat-label">Completion Rate</div>
            <div className="stat-value">{performance.completionPercentage}%</div>
          </div>
          <div className="stat-icon" style={{ background: 'var(--success-soft)', color: 'var(--success)' }}><CheckCircle2 size={22} /></div>
        </div>
        <div className="card stat-card">
          <div>
            <div className="stat-label">On-Time Completion</div>
            <div className="stat-value">{performance.onTimeRate}%</div>
          </div>
          <div className="stat-icon" style={{ background: 'var(--info-soft)', color: 'var(--info)' }}><Clock size={22} /></div>
        </div>
        <div className="card stat-card">
          <div>
            <div className="stat-label">Overdue Tasks</div>
            <div className="stat-value" style={{ color: performance.overdueTasks > 0 ? 'var(--danger)' : 'inherit' }}>{performance.overdueTasks}</div>
          </div>
          <div className="stat-icon" style={{ background: 'var(--danger-soft)', color: 'var(--danger)' }}><AlertTriangle size={22} /></div>
        </div>
      </div>

      <div className="charts-grid">
        <div className="card">
          <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '12px' }}>Weekly Performance</h3>
          <div style={{ width: '100%', height: 210 }}>
            <ResponsiveContainer>
              <BarChart data={stats.weeklyProductivity || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                <XAxis dataKey="label" stroke="var(--text-muted)" />
                <YAxis allowDecimals={false} stroke="var(--text-muted)" />
                <Tooltip />
                <Bar dataKey="completed" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card">
          <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '12px' }}>Monthly Performance</h3>
          <div style={{ width: '100%', height: 210 }}>
            <ResponsiveContainer>
              <BarChart data={stats.monthlyProductivity || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                <XAxis dataKey="label" stroke="var(--text-muted)" />
                <YAxis allowDecimals={false} stroke="var(--text-muted)" />
                <Tooltip />
                <Bar dataKey="completed" fill="#6366f1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="card">
        <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '12px' }}>Task Completion History ({tasks.length})</h3>
        {tasks.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No tasks recorded for this student.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Subject</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Deadline</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((t) => (
                  <tr key={t._id}>
                    <td style={{ fontWeight: 600 }}>{t.title}</td>
                    <td>{t.subject}</td>
                    <td><span className={`badge badge-${t.priority.toLowerCase()}`}>{t.priority}</span></td>
                    <td><span className={`badge ${t.status === 'Completed' ? 'badge-completed' : 'badge-pending'}`}>{t.status}</span></td>
                    <td>{new Date(t.deadline).toLocaleString()}</td>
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

export default StudentDetailPage;

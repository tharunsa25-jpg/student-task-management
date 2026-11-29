import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  ListTodo,
  Plus,
  Calendar,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  CartesianGrid,
} from 'recharts';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import TaskModal from '../components/TaskModal';

const STATUS_COLORS = ['#94a3b8', '#0ea5e9', '#10b981'];

const DashboardPage = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const fetchStats = async () => {
    try {
      const res = await api.get('/tasks/stats');
      setStats(res.data.stats);
    } catch (err) {
      console.error('Failed to load dashboard stats:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const handleCreateTask = async (payload) => {
    await api.post('/tasks', payload);
    await fetchStats();
  };

  if (loading) {
    return <div className="card">Loading dashboard analytics...</div>;
  }

  const priorityData = [
    { name: 'High', count: stats?.byPriority?.High || 0 },
    { name: 'Medium', count: stats?.byPriority?.Medium || 0 },
    { name: 'Low', count: stats?.byPriority?.Low || 0 },
  ];

  const statusData = [
    { name: 'Pending', value: stats?.pending || 0 },
    { name: 'In Progress', value: stats?.inProgress || 0 },
    { name: 'Completed', value: stats?.completed || 0 },
  ];

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '14px',
          marginBottom: '22px',
        }}
      >
        <div>
          <h2 style={{ fontSize: '1.45rem', fontWeight: 800 }}>
            Welcome back, {user?.name?.split(' ')[0] || 'Student'}
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            {user?.department} · {user?.semester}
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setModalOpen(true)}>
          <Plus size={18} />
          <span>New Task</span>
        </button>
      </div>

      {stats?.overdue > 0 && (
        <div className="alert alert-danger">
          <AlertTriangle size={20} style={{ flexShrink: 0, marginTop: '2px' }} />
          <div>
            <strong>Overdue Task Alert:</strong> You have {stats.overdue} overdue task
            {stats.overdue > 1 ? 's' : ''} past deadline.{' '}
            <Link to="/tasks?overdue=true" style={{ textDecoration: 'underline', fontWeight: 700 }}>
              Review overdue tasks
            </Link>
          </div>
        </div>
      )}

      <div className="stats-grid">
        <div className="card stat-card">
          <div>
            <div className="stat-label">Total Tasks</div>
            <div className="stat-value">{stats?.total || 0}</div>
          </div>
          <div className="stat-icon" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
            <ListTodo size={24} />
          </div>
        </div>

        <div className="card stat-card">
          <div>
            <div className="stat-label">In Progress</div>
            <div className="stat-value">{stats?.inProgress || 0}</div>
          </div>
          <div className="stat-icon" style={{ background: 'var(--info-soft)', color: 'var(--info)' }}>
            <Clock size={24} />
          </div>
        </div>

        <div className="card stat-card">
          <div>
            <div className="stat-label">Completed</div>
            <div className="stat-value">{stats?.completed || 0}</div>
          </div>
          <div className="stat-icon" style={{ background: 'var(--success-soft)', color: 'var(--success)' }}>
            <CheckCircle2 size={24} />
          </div>
        </div>

        <div className="card stat-card">
          <div>
            <div className="stat-label">Completion Rate</div>
            <div className="stat-value">{stats?.completionPercentage || 0}%</div>
          </div>
          <div className="stat-icon" style={{ background: 'var(--warning-soft)', color: 'var(--warning)' }}>
            <TrendingUp size={24} />
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="card" style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
          <span style={{ fontWeight: 600, fontSize: '0.92rem' }}>Overall Task Completion</span>
          <span style={{ fontWeight: 700, color: 'var(--accent)' }}>
            {stats?.completionPercentage || 0}%
          </span>
        </div>
        <div
          style={{
            height: '12px',
            borderRadius: '999px',
            background: 'var(--bg-tertiary)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: `${stats?.completionPercentage || 0}%`,
              height: '100%',
              background: 'linear-gradient(90deg, var(--accent), var(--success))',
              borderRadius: '999px',
              transition: 'width 0.4s ease',
            }}
          />
        </div>
      </div>

      {/* Charts */}
      <div className="charts-grid">
        <div className="card">
          <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '16px' }}>
            Tasks by Priority
          </h3>
          <div style={{ width: '100%', height: 220 }}>
            <ResponsiveContainer>
              <BarChart data={priorityData}>
                <XAxis dataKey="name" stroke="var(--text-muted)" />
                <YAxis allowDecimals={false} stroke="var(--text-muted)" />
                <Tooltip />
                <Bar dataKey="count" fill="#4f46e5" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '16px' }}>
            Tasks by Status
          </h3>
          <div style={{ width: '100%', height: 220 }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie
                  data={statusData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={78}
                  label
                >
                  {statusData.map((_, idx) => (
                    <Cell key={idx} fill={STATUS_COLORS[idx % STATUS_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '16px' }}>
            Weekly Productivity (7 Days)
          </h3>
          <div style={{ width: '100%', height: 220 }}>
            <ResponsiveContainer>
              <AreaChart data={stats?.weeklyProductivity || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                <XAxis dataKey="label" stroke="var(--text-muted)" />
                <YAxis allowDecimals={false} stroke="var(--text-muted)" />
                <Tooltip />
                <Area type="monotone" dataKey="completed" stroke="#10b981" fill="rgba(16,185,129,0.2)" name="Completed" />
                <Area type="monotone" dataKey="created" stroke="#6366f1" fill="rgba(99,102,241,0.15)" name="Created" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '16px' }}>
            Monthly Productivity (4 Weeks)
          </h3>
          <div style={{ width: '100%', height: 220 }}>
            <ResponsiveContainer>
              <BarChart data={stats?.monthlyProductivity || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                <XAxis dataKey="label" stroke="var(--text-muted)" />
                <YAxis allowDecimals={false} stroke="var(--text-muted)" />
                <Tooltip />
                <Bar dataKey="completed" fill="#10b981" radius={[6, 6, 0, 0]} name="Completed" />
                <Bar dataKey="created" fill="#0ea5e9" radius={[6, 6, 0, 0]} name="Created" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Upcoming Deadlines */}
      <div className="card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '14px',
          }}
        >
          <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>Upcoming Deadlines (Next 7 Days)</h3>
          <Link to="/tasks" style={{ color: 'var(--accent)', fontSize: '0.86rem', fontWeight: 600 }}>
            View All Tasks
          </Link>
        </div>

        {!stats?.upcomingDeadlines?.length ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            No upcoming tasks due in the next 7 days.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {stats.upcomingDeadlines.map((t) => (
              <div
                key={t._id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '12px 14px',
                  borderRadius: '10px',
                  background: 'var(--bg-primary)',
                  border: '1px solid var(--border-color)',
                }}
              >
                <div>
                  <div style={{ fontWeight: 600 }}>{t.title}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    {t.subject}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span className={`badge badge-${t.priority.toLowerCase()}`}>{t.priority}</span>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      fontSize: '0.8rem',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <Calendar size={14} />
                    {new Date(t.deadline).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <TaskModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleCreateTask}
      />
    </div>
  );
};

export default DashboardPage;

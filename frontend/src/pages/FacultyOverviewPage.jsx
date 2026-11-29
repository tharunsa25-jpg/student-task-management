import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  UserCheck,
  BookOpen,
  CheckCircle2,
  Clock,
  AlertTriangle,
  TrendingUp,
  Award,
} from 'lucide-react';
import api from '../services/api';

const FacultyOverviewPage = () => {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get('/faculty/overview');
        setOverview(res.data.overview);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <div className="card">Loading faculty overview from MongoDB...</div>;

  const cards = [
    { label: 'Registered Students', value: overview?.totalRegisteredStudents ?? 0, icon: Users, color: '#6366f1' },
    { label: 'Active Students (7d)', value: overview?.totalActiveStudents ?? 0, icon: UserCheck, color: '#10b981' },
    { label: 'Total Assignments', value: overview?.totalAssignments ?? 0, icon: BookOpen, color: '#0ea5e9' },
    { label: 'Completed Tasks', value: overview?.totalCompletedTasks ?? 0, icon: CheckCircle2, color: '#22c55e' },
    { label: 'Pending Tasks', value: overview?.totalPendingTasks ?? 0, icon: Clock, color: '#f59e0b' },
    { label: 'Overdue Tasks', value: overview?.totalOverdueTasks ?? 0, icon: AlertTriangle, color: '#ef4444' },
    { label: 'Class Completion Rate', value: `${overview?.overallClassCompletionRate ?? 0}%`, icon: TrendingUp, color: '#8b5cf6' },
    { label: 'Avg Student Score', value: `${overview?.averageStudentPerformance ?? 0}/100`, icon: Award, color: '#06b6d4' },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '22px' }}>
        <div>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 800 }}>Faculty & Academic Overview</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
            Live institutional metrics aggregated from MongoDB student and task collections
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <Link to="/faculty/students" className="btn btn-secondary btn-sm">View Students</Link>
          <Link to="/faculty/assignments" className="btn btn-primary btn-sm">Create Assignment</Link>
        </div>
      </div>

      <div className="stats-grid">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="card stat-card">
              <div>
                <div className="stat-label">{c.label}</div>
                <div className="stat-value">{c.value}</div>
              </div>
              <div className="stat-icon" style={{ background: `${c.color}22`, color: c.color }}>
                <Icon size={22} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default FacultyOverviewPage;

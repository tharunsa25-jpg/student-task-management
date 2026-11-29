import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Search, ArrowRight } from 'lucide-react';
import api from '../services/api';

const StudentsListPage = () => {
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('All');
  const [loading, setLoading] = useState(true);

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.append('search', search.trim());
      if (department !== 'All') params.append('department', department);
      const res = await api.get(`/students?${params.toString()}`);
      setStudents(res.data.students || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [search, department]);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  return (
    <div>
      <div style={{ marginBottom: '20px' }}>
        <h2 style={{ fontSize: '1.35rem', fontWeight: 800 }}>Student Directory & Tracking</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
          Click any student to inspect their individual task history, weekly/monthly performance, and reports
        </p>
      </div>

      <div className="card" style={{ marginBottom: '20px', padding: '16px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 220px', gap: '12px' }}>
          <div style={{ position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              className="form-input"
              style={{ paddingLeft: '36px' }}
              placeholder="Search by name, email, or student ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select className="form-select" value={department} onChange={(e) => setDepartment(e.target.value)}>
            <option value="All">All Departments</option>
            <option value="Computer Science">Computer Science</option>
            <option value="Information Technology">Information Technology</option>
            <option value="Electronics">Electronics</option>
          </select>
        </div>
      </div>

      <div className="card">
        {loading ? (
          <p>Loading students...</p>
        ) : students.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No students found.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Student ID</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Registered</th>
                  <th>Tasks</th>
                  <th>Completed</th>
                  <th>Pending</th>
                  <th>Overdue</th>
                  <th>Completion %</th>
                  <th>Last Active</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => (
                  <tr key={s.id}>
                    <td>{s.studentId}</td>
                    <td style={{ fontWeight: 700 }}>
                      <Link to={`/faculty/students/${s.id}`} style={{ color: 'var(--accent)' }}>
                        {s.name}
                      </Link>
                    </td>
                    <td>{s.email}</td>
                    <td>{new Date(s.registeredAt).toLocaleDateString()}</td>
                    <td>{s.totalTasks}</td>
                    <td style={{ color: 'var(--success)', fontWeight: 600 }}>{s.completedTasks}</td>
                    <td>{s.pendingTasks}</td>
                    <td style={{ color: s.overdueTasks > 0 ? 'var(--danger)' : 'inherit', fontWeight: 600 }}>
                      {s.overdueTasks}
                    </td>
                    <td>
                      <span className="badge badge-progress">{s.completionPercentage}%</span>
                    </td>
                    <td>{s.lastActive ? new Date(s.lastActive).toLocaleDateString() : 'N/A'}</td>
                    <td>
                      <Link to={`/faculty/students/${s.id}`} className="btn btn-secondary btn-sm">
                        <ArrowRight size={14} />
                      </Link>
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

export default StudentsListPage;

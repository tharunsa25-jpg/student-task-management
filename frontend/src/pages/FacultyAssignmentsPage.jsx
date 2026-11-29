import { useState, useEffect } from 'react';
import { Plus, CheckCircle2, Calendar, Users } from 'lucide-react';
import api from '../services/api';

const FacultyAssignmentsPage = () => {
  const [assignments, setAssignments] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    subject: 'DevOps Engineering',
    priority: 'High',
    deadline: '',
    assignToAll: true,
    assignedTo: [],
    maxScore: 100,
  });
  const [message, setMessage] = useState('');

  const loadData = async () => {
    try {
      const [aRes, sRes] = await Promise.all([api.get('/assignments'), api.get('/students')]);
      setAssignments(aRes.data.assignments || []);
      setStudents(sRes.data.students || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setMessage('');
    const res = await api.post('/assignments', {
      ...form,
      deadline: new Date(form.deadline).toISOString(),
    });
    setMessage(res.data.message);
    setShowForm(false);
    setForm({
      title: '',
      description: '',
      subject: 'DevOps Engineering',
      priority: 'High',
      deadline: '',
      assignToAll: true,
      assignedTo: [],
      maxScore: 100,
    });
    await loadData();
  };

  const handleGrade = async (submissionId) => {
    const grade = window.prompt('Enter score (0-100):', '90');
    if (grade === null) return;
    const feedback = window.prompt('Enter feedback:', 'Well structured submission.');
    await api.put(`/assignments/submissions/${submissionId}/review`, {
      grade: Number(grade),
      feedback: feedback || '',
    });
    await loadData();
  };

  if (loading) return <div className="card">Loading assignments...</div>;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '20px' }}>
        <div>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 800 }}>Assignment Management</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
            Create assignments for individual students or the entire class and review submissions
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
          <Plus size={18} /> {showForm ? 'Close Form' : 'Create Assignment'}
        </button>
      </div>

      {message && (
        <div className="alert alert-success">
          <CheckCircle2 size={18} /> <span>{message}</span>
        </div>
      )}

      {showForm && (
        <div className="card" style={{ marginBottom: '20px' }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '14px' }}>New Assignment</h3>
          <form onSubmit={handleCreate}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="form-group">
                <label className="form-label">Title *</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Subject</label>
                <input
                  type="text"
                  className="form-input"
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Priority</label>
                <select className="form-select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Deadline *</label>
                <input
                  type="datetime-local"
                  className="form-input"
                  value={form.deadline}
                  onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                rows={2}
                className="form-textarea"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600, fontSize: '0.88rem' }}>
                <input
                  type="checkbox"
                  checked={form.assignToAll}
                  onChange={(e) => setForm({ ...form, assignToAll: e.target.checked })}
                />
                Assign to All Active Students ({students.length})
              </label>
            </div>

            {!form.assignToAll && (
              <div className="form-group">
                <label className="form-label">Select Students</label>
                <select
                  multiple
                  className="form-select"
                  style={{ height: '110px' }}
                  value={form.assignedTo}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      assignedTo: Array.from(e.target.selectedOptions, (o) => o.value),
                    })
                  }
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.studentId || s.email})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button type="submit" className="btn btn-primary">Publish Assignment</button>
          </form>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {assignments.map((a) => (
          <div key={a._id} className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginBottom: '10px' }}>
              <div>
                <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>{a.title}</h3>
                <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>{a.description}</p>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '6px', display: 'flex', gap: '14px' }}>
                  <span>{a.subject}</span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <Calendar size={13} /> Due: {new Date(a.deadline).toLocaleString()}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <Users size={13} /> Submitted: {a.submittedCount}/{a.totalAssigned}
                  </span>
                </div>
              </div>
              <span className={`badge badge-${(a.priority || 'medium').toLowerCase()}`}>{a.priority}</span>
            </div>

            {a.submissions?.length > 0 && (
              <div className="table-wrap" style={{ marginTop: '12px' }}>
                <table>
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Status</th>
                      <th>Submission</th>
                      <th>Grade</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {a.submissions.map((sub) => (
                      <tr key={sub._id}>
                        <td>{sub.student?.name || 'Student'}</td>
                        <td><span className={`badge ${sub.status === 'Reviewed' ? 'badge-completed' : 'badge-progress'}`}>{sub.status}</span></td>
                        <td style={{ maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {sub.submissionText || '—'}
                          {sub.submissionLink && (
                            <div>
                              <a href={sub.submissionLink} target="_blank" rel="noreferrer" style={{ color: 'var(--accent)', fontSize: '0.78rem' }}>
                                View Link
                              </a>
                            </div>
                          )}
                        </td>
                        <td>{sub.grade !== null && sub.grade !== undefined ? `${sub.grade}/${a.maxScore}` : '—'}</td>
                        <td>
                          {sub.status === 'Submitted' && (
                            <button className="btn btn-secondary btn-sm" onClick={() => handleGrade(sub._id)}>
                              Review & Grade
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default FacultyAssignmentsPage;

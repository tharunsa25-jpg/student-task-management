import { useState, useEffect } from 'react';
import { BookOpen, Send, CheckCircle2, Calendar } from 'lucide-react';
import api from '../services/api';

const StudentAssignmentsPage = () => {
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeId, setActiveId] = useState(null);
  const [submissionText, setSubmissionText] = useState('');
  const [submissionLink, setSubmissionLink] = useState('');
  const [message, setMessage] = useState('');

  const fetchAssignments = async () => {
    try {
      const res = await api.get('/assignments');
      setAssignments(res.data.assignments || []);
    } catch (err) {
      console.error('Failed to fetch assignments:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssignments();
  }, []);

  const handleSubmit = async (e, id) => {
    e.preventDefault();
    setMessage('');
    await api.post(`/assignments/${id}/submit`, { submissionText, submissionLink });
    setActiveId(null);
    setSubmissionText('');
    setSubmissionLink('');
    setMessage('Assignment submitted and synced with your task list.');
    await fetchAssignments();
  };

  if (loading) return <div className="card">Loading assigned coursework...</div>;

  return (
    <div>
      <div style={{ marginBottom: '20px' }}>
        <h2 style={{ fontSize: '1.35rem', fontWeight: 800 }}>Academic Assignments</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
          Coursework assigned by your instructors. Submitting automatically marks the linked task complete.
        </p>
      </div>

      {message && (
        <div className="alert alert-success">
          <CheckCircle2 size={18} />
          <span>{message}</span>
        </div>
      )}

      {assignments.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
          <BookOpen size={36} style={{ color: 'var(--text-muted)', marginBottom: '10px' }} />
          <p style={{ color: 'var(--text-secondary)' }}>No active assignments assigned yet.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {assignments.map((a) => {
            const sub = a.mySubmission;
            const isSubmitted = sub?.status === 'Submitted' || sub?.status === 'Reviewed';
            return (
              <div key={a._id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                      <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>{a.title}</h3>
                      <span className={`badge badge-${(a.priority || 'medium').toLowerCase()}`}>
                        {a.priority}
                      </span>
                      <span className={`badge ${isSubmitted ? 'badge-completed' : 'badge-pending'}`}>
                        {sub?.status || 'Pending'}
                      </span>
                    </div>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginTop: '6px' }}>
                      {a.description || 'No description provided.'}
                    </p>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '8px', display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                      <span>Subject: {a.subject}</span>
                      <span>Instructor: {a.createdBy?.name || 'Faculty'}</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <Calendar size={13} /> Due: {new Date(a.deadline).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div>
                    {!isSubmitted && (
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => setActiveId(activeId === a._id ? null : a._id)}
                      >
                        <Send size={14} /> Submit Work
                      </button>
                    )}
                    {sub?.status === 'Reviewed' && (
                      <div className="badge badge-completed">
                        Grade: {sub.grade}/{a.maxScore}
                      </div>
                    )}
                  </div>
                </div>

                {sub?.feedback && (
                  <div className="alert alert-success" style={{ marginTop: '12px', marginBottom: 0 }}>
                    <strong>Faculty Feedback:</strong> {sub.feedback}
                  </div>
                )}

                {activeId === a._id && (
                  <form
                    onSubmit={(e) => handleSubmit(e, a._id)}
                    style={{
                      marginTop: '16px',
                      paddingTop: '14px',
                      borderTop: '1px solid var(--border-color)',
                    }}
                  >
                    <div className="form-group">
                      <label className="form-label">Submission Notes</label>
                      <textarea
                        rows={2}
                        className="form-textarea"
                        placeholder="Summary of your work..."
                        value={submissionText}
                        onChange={(e) => setSubmissionText(e.target.value)}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">GitHub / Drive Link (Optional)</label>
                      <input
                        type="url"
                        className="form-input"
                        placeholder="https://github.com/username/repo"
                        value={submissionLink}
                        onChange={(e) => setSubmissionLink(e.target.value)}
                      />
                    </div>
                    <button type="submit" className="btn btn-primary btn-sm">
                      Confirm Submission
                    </button>
                  </form>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default StudentAssignmentsPage;

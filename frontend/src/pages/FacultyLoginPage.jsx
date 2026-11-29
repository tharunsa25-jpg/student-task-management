import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, LogIn, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const FacultyLoginPage = () => {
  const { facultyLogin } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await facultyLogin(email, password);
      if (data.user?.role === 'ADMIN') {
        navigate('/devops');
      } else {
        navigate('/faculty/overview');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Access denied or invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="auth-page"
      style={{
        background: 'radial-gradient(circle at top left, rgba(99,102,241,0.22), transparent 45%), #070c17',
        color: '#f8fafc',
      }}
    >
      <div
        className="auth-card"
        style={{
          background: '#0f172a',
          borderColor: '#1e293b',
          color: '#f8fafc',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
          <div
            className="brand-icon"
            style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
          >
            <ShieldCheck size={22} />
          </div>
          <div>
            <h1 style={{ fontSize: '1.3rem', fontWeight: 800 }}>Faculty & Admin Command</h1>
            <p style={{ fontSize: '0.84rem', color: '#94a3b8' }}>
              Authorized Teacher & DevOps Administrator Access
            </p>
          </div>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" style={{ color: '#cbd5e1' }}>
              Institutional Email
            </label>
            <input
              type="email"
              className="form-input"
              style={{ background: '#070c17', borderColor: '#334155', color: '#f8fafc' }}
              placeholder="faculty@taskflow.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" style={{ color: '#cbd5e1' }}>
              Password
            </label>
            <input
              type="password"
              className="form-input"
              style={{ background: '#070c17', borderColor: '#334155', color: '#f8fafc' }}
              placeholder="Enter authorized password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: '6px' }}
            disabled={loading}
          >
            <LogIn size={18} />
            <span>{loading ? 'Authenticating...' : 'Authenticate to Portal'}</span>
          </button>
        </form>

        <div style={{ marginTop: '20px', textAlign: 'center' }}>
          <Link
            to="/login"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '0.85rem',
              color: '#94a3b8',
            }}
          >
            <ArrowLeft size={15} />
            <span>Back to Student Login</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default FacultyLoginPage;

import { useState, useEffect } from 'react';
import { UserPlus, ShieldCheck } from 'lucide-react';
import api from '../services/api';

const AdminUsersPage = () => {
  const [users, setUsers] = useState([]);
  const [roleFilter, setRoleFilter] = useState('All');
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'TEACHER',
    department: 'Computer Science',
    employeeId: '',
  });
  const [message, setMessage] = useState('');

  const fetchUsers = async () => {
    const q = roleFilter !== 'All' ? `?role=${roleFilter}` : '';
    const res = await api.get(`/admin/users${q}`);
    setUsers(res.data.users || []);
  };

  useEffect(() => {
    fetchUsers();
  }, [roleFilter]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setMessage('');
    await api.post('/admin/users', form);
    setMessage(`Created ${form.role} account for ${form.email}`);
    setShowCreate(false);
    setForm({ name: '', email: '', password: '', role: 'TEACHER', department: 'Computer Science', employeeId: '' });
    await fetchUsers();
  };

  const toggleActive = async (u) => {
    await api.patch(`/admin/users/${u.id}`, { isActive: !u.isActive });
    await fetchUsers();
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '20px' }}>
        <div>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 800 }}>User & Role Management (RBAC)</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
            Manage Student, Teacher, and Administrator accounts securely
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreate(!showCreate)}>
          <UserPlus size={18} /> {showCreate ? 'Cancel' : 'Provision Teacher / Admin'}
        </button>
      </div>

      {message && (
        <div className="alert alert-success">
          <ShieldCheck size={18} /> <span>{message}</span>
        </div>
      )}

      {showCreate && (
        <div className="card" style={{ marginBottom: '20px' }}>
          <form onSubmit={handleCreate}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input type="text" className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input type="email" className="form-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label">Role *</label>
                <select className="form-select" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                  <option value="TEACHER">TEACHER</option>
                  <option value="ADMIN">ADMIN</option>
                  <option value="STUDENT">STUDENT</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Temporary Password *</label>
                <input type="password" className="form-input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
              </div>
            </div>
            <button type="submit" className="btn btn-primary btn-sm">Create Account</button>
          </form>
        </div>
      )}

      <div className="card">
        <div style={{ marginBottom: '14px', maxWidth: '220px' }}>
          <select className="form-select" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
            <option value="All">All Roles</option>
            <option value="STUDENT">Students</option>
            <option value="TEACHER">Teachers</option>
            <option value="ADMIN">Admins</option>
          </select>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Department</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td style={{ fontWeight: 700 }}>{u.name}</td>
                  <td>{u.email}</td>
                  <td><span className="badge badge-progress">{u.role}</span></td>
                  <td>{u.department}</td>
                  <td>
                    <span className={`badge ${u.isActive ? 'badge-completed' : 'badge-high'}`}>
                      {u.isActive ? 'Active' : 'Disabled'}
                    </span>
                  </td>
                  <td>
                    <button className="btn btn-secondary btn-sm" onClick={() => toggleActive(u)}>
                      {u.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminUsersPage;

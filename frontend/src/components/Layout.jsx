import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  CheckSquare,
  Activity,
  User,
  LogOut,
  Sun,
  Moon,
  Menu,
  X,
  GraduationCap,
  Users,
  BookOpen,
  BarChart3,
  Trophy,
  FileDown,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const Layout = ({ children, pageTitle }) => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const role = user?.role || 'STUDENT';

  const handleLogout = () => {
    const wasPrivileged = role === 'ADMIN' || role === 'TEACHER';
    logout();
    navigate(wasPrivileged ? '/faculty-login' : '/login');
  };

  const studentNav = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/tasks', label: 'My Tasks', icon: CheckSquare },
    { to: '/assignments', label: 'Assignments', icon: BookOpen },
    { to: '/performance', label: 'My Performance', icon: TrendingUp },
    { to: '/profile', label: 'Profile', icon: User },
  ];

  const teacherNav = [
    { to: '/faculty/overview', label: 'Overview', icon: LayoutDashboard },
    { to: '/faculty/students', label: 'Students', icon: Users },
    { to: '/faculty/assignments', label: 'Assignments', icon: BookOpen },
    { to: '/faculty/analytics', label: 'Performance Analytics', icon: BarChart3 },
    { to: '/faculty/leaderboard', label: 'Leaderboard', icon: Trophy },
    { to: '/faculty/reports', label: 'Reports', icon: FileDown },
    { to: '/profile', label: 'Profile', icon: User },
  ];

  const adminNav = [
    { to: '/faculty/overview', label: 'Overview', icon: LayoutDashboard },
    { to: '/faculty/students', label: 'Students', icon: Users },
    { to: '/admin/users', label: 'User Management', icon: ShieldCheck },
    { to: '/faculty/assignments', label: 'Assignments', icon: BookOpen },
    { to: '/faculty/analytics', label: 'Performance Analytics', icon: BarChart3 },
    { to: '/faculty/reports', label: 'Reports', icon: FileDown },
    { to: '/devops', label: 'DevOps Command Center', icon: Activity },
    { to: '/profile', label: 'Settings', icon: User },
  ];

  const navItems = role === 'ADMIN' ? adminNav : role === 'TEACHER' ? teacherNav : studentNav;

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-icon">
            <GraduationCap size={22} />
          </div>
          <div>
            <div className="brand-title">TaskFlow</div>
            <div className="brand-subtitle">{role} PORTAL</div>
          </div>
          <button
            className="mobile-menu-btn"
            style={{ marginLeft: 'auto' }}
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="nav-list">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              onClick={() => setSidebarOpen(false)}
            >
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '8px 10px',
              borderRadius: '10px',
              background: 'var(--bg-tertiary)',
            }}
          >
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: '50%',
                background: user?.avatarColor || '#4f46e5',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                fontSize: '0.85rem',
                flexShrink: 0,
              }}
            >
              {user?.name?.charAt(0).toUpperCase() || 'U'}
            </div>
            <div style={{ overflow: 'hidden' }}>
              <div
                style={{
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {user?.name || 'User'}
              </div>
              <div
                style={{
                  fontSize: '0.73rem',
                  color: 'var(--text-muted)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {role} · {user?.studentId || user?.employeeId || user?.department}
              </div>
            </div>
          </div>

          <button className="nav-item" onClick={handleLogout} style={{ color: 'var(--danger)' }}>
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
            <h1 style={{ fontSize: '1.15rem', fontWeight: 700 }}>{pageTitle}</h1>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span className="badge badge-progress">{role}</span>
            <button
              className="btn btn-secondary btn-sm"
              onClick={toggleTheme}
              title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            >
              {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
              <span>{theme === 'light' ? 'Dark' : 'Light'}</span>
            </button>
          </div>
        </header>

        <main className="page-content">{children}</main>
      </div>
    </div>
  );
};

export default Layout;

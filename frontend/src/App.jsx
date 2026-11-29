import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import FacultyLoginPage from './pages/FacultyLoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import TasksPage from './pages/TasksPage';
import StudentAssignmentsPage from './pages/StudentAssignmentsPage';
import StudentPerformancePage from './pages/StudentPerformancePage';
import FacultyOverviewPage from './pages/FacultyOverviewPage';
import StudentsListPage from './pages/StudentsListPage';
import StudentDetailPage from './pages/StudentDetailPage';
import FacultyAssignmentsPage from './pages/FacultyAssignmentsPage';
import ClassAnalyticsPage from './pages/ClassAnalyticsPage';
import ReportsPage from './pages/ReportsPage';
import AdminUsersPage from './pages/AdminUsersPage';
import DevOpsPage from './pages/DevOpsPage';
import ProfilePage from './pages/ProfilePage';

const getDefaultRouteForRole = (role) => {
  if (role === 'ADMIN') return '/devops';
  if (role === 'TEACHER') return '/faculty/overview';
  return '/dashboard';
};

const ProtectedRoute = ({ children, title, allowedRoles }) => {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="auth-page">
        <div className="card">Loading session...</div>
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getDefaultRouteForRole(user.role)} replace />;
  }
  return <Layout pageTitle={title}>{children}</Layout>;
};

const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) return <Navigate to={getDefaultRouteForRole(user.role)} replace />;
  return children;
};

const App = () => {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
            <Route path="/faculty-login" element={<PublicRoute><FacultyLoginPage /></PublicRoute>} />
            <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />

            {/* Student Routes */}
            <Route path="/dashboard" element={<ProtectedRoute title="Student Dashboard" allowedRoles={['STUDENT']}><DashboardPage /></ProtectedRoute>} />
            <Route path="/tasks" element={<ProtectedRoute title="My Tasks" allowedRoles={['STUDENT']}><TasksPage /></ProtectedRoute>} />
            <Route path="/assignments" element={<ProtectedRoute title="Academic Assignments" allowedRoles={['STUDENT']}><StudentAssignmentsPage /></ProtectedRoute>} />
            <Route path="/performance" element={<ProtectedRoute title="My Performance" allowedRoles={['STUDENT']}><StudentPerformancePage /></ProtectedRoute>} />

            {/* Teacher & Admin Routes */}
            <Route path="/faculty/overview" element={<ProtectedRoute title="Faculty Overview" allowedRoles={['TEACHER', 'ADMIN']}><FacultyOverviewPage /></ProtectedRoute>} />
            <Route path="/faculty/students" element={<ProtectedRoute title="Student Directory" allowedRoles={['TEACHER', 'ADMIN']}><StudentsListPage /></ProtectedRoute>} />
            <Route path="/faculty/students/:id" element={<ProtectedRoute title="Student Performance" allowedRoles={['TEACHER', 'ADMIN']}><StudentDetailPage /></ProtectedRoute>} />
            <Route path="/faculty/assignments" element={<ProtectedRoute title="Assignment Management" allowedRoles={['TEACHER', 'ADMIN']}><FacultyAssignmentsPage /></ProtectedRoute>} />
            <Route path="/faculty/analytics" element={<ProtectedRoute title="Class Analytics" allowedRoles={['TEACHER', 'ADMIN']}><ClassAnalyticsPage defaultView="analytics" /></ProtectedRoute>} />
            <Route path="/faculty/leaderboard" element={<ProtectedRoute title="Leaderboard" allowedRoles={['TEACHER', 'ADMIN']}><ClassAnalyticsPage defaultView="leaderboard" /></ProtectedRoute>} />
            <Route path="/faculty/reports" element={<ProtectedRoute title="Academic Reports" allowedRoles={['TEACHER', 'ADMIN']}><ReportsPage /></ProtectedRoute>} />

            {/* Admin-Only Routes */}
            <Route path="/admin/users" element={<ProtectedRoute title="User Management" allowedRoles={['ADMIN']}><AdminUsersPage /></ProtectedRoute>} />
            <Route path="/devops" element={<ProtectedRoute title="DevOps Command Center" allowedRoles={['ADMIN']}><DevOpsPage /></ProtectedRoute>} />

            {/* Shared Profile */}
            <Route path="/profile" element={<ProtectedRoute title="Profile & Settings"><ProfilePage /></ProtectedRoute>} />

            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;

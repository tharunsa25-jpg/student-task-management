import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  Calendar,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import api from '../services/api';
import TaskModal from '../components/TaskModal';

const TasksPage = () => {
  const [searchParams] = useSearchParams();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [overdueOnly, setOverdueOnly] = useState(searchParams.get('overdue') === 'true');
  const [sortBy, setSortBy] = useState('deadline');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.append('search', search.trim());
      if (statusFilter !== 'All') params.append('status', statusFilter);
      if (priorityFilter !== 'All') params.append('priority', priorityFilter);
      if (overdueOnly) params.append('overdue', 'true');
      params.append('sortBy', sortBy);

      const res = await api.get(`/tasks?${params.toString()}`);
      setTasks(res.data.tasks);
    } catch (err) {
      console.error('Error fetching tasks:', err);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, priorityFilter, overdueOnly, sortBy]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const handleSaveTask = async (payload) => {
    if (editingTask) {
      await api.put(`/tasks/${editingTask._id}`, payload);
    } else {
      await api.post('/tasks', payload);
    }
    setEditingTask(null);
    await fetchTasks();
  };

  const handleQuickComplete = async (task) => {
    const nextStatus = task.status === 'Completed' ? 'Pending' : 'Completed';
    await api.put(`/tasks/${task._id}`, { status: nextStatus });
    await fetchTasks();
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this task permanently?')) return;
    await api.delete(`/tasks/${id}`);
    await fetchTasks();
  };

  const getStatusBadgeClass = (status) => {
    if (status === 'Completed') return 'badge-completed';
    if (status === 'In Progress') return 'badge-progress';
    return 'badge-pending';
  };

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '20px',
        }}
      >
        <div>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 800 }}>My Academic Tasks</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
            Create, filter, prioritize, and track your assignments and deadlines
          </p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => {
            setEditingTask(null);
            setModalOpen(true);
          }}
        >
          <Plus size={18} />
          <span>Add Task</span>
        </button>
      </div>

      {/* Filters */}
      <div className="card" style={{ marginBottom: '20px', padding: '16px' }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '12px',
            alignItems: 'center',
          }}
        >
          <div style={{ position: 'relative' }}>
            <Search
              size={16}
              style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
              }}
            />
            <input
              type="text"
              className="form-input"
              style={{ paddingLeft: '36px' }}
              placeholder="Search tasks or subjects..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="form-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>

          <select
            className="form-select"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
          >
            <option value="All">All Priorities</option>
            <option value="High">High Priority</option>
            <option value="Medium">Medium Priority</option>
            <option value="Low">Low Priority</option>
          </select>

          <select
            className="form-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="deadline">Sort by Deadline</option>
            <option value="newest">Sort by Newest</option>
            <option value="priority">Sort by Priority</option>
          </select>

          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '0.88rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={overdueOnly}
              onChange={(e) => setOverdueOnly(e.target.checked)}
            />
            Overdue Only
          </label>
        </div>
      </div>

      {/* Task List */}
      {loading ? (
        <div className="card">Loading tasks...</div>
      ) : tasks.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '42px 20px' }}>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '14px' }}>
            No tasks match your current filters.
          </p>
          <button
            className="btn btn-primary"
            onClick={() => {
              setEditingTask(null);
              setModalOpen(true);
            }}
          >
            <Plus size={16} /> Create Your First Task
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {tasks.map((task) => {
            const isOverdue =
              task.status !== 'Completed' && new Date(task.deadline) < new Date();
            return (
              <div
                key={task._id}
                className="card"
                style={{
                  padding: '18px 20px',
                  borderLeft: isOverdue
                    ? '4px solid var(--danger)'
                    : task.status === 'Completed'
                    ? '4px solid var(--success)'
                    : '4px solid var(--accent)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    flexWrap: 'wrap',
                    gap: '12px',
                  }}
                >
                  <div style={{ flex: 1, minWidth: '220px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                      <h3
                        style={{
                          fontSize: '1.02rem',
                          fontWeight: 700,
                          textDecoration: task.status === 'Completed' ? 'line-through' : 'none',
                          opacity: task.status === 'Completed' ? 0.7 : 1,
                        }}
                      >
                        {task.title}
                      </h3>
                      <span className={`badge badge-${task.priority.toLowerCase()}`}>
                        {task.priority}
                      </span>
                      <span className={`badge ${getStatusBadgeClass(task.status)}`}>
                        {task.status}
                      </span>
                      {isOverdue && (
                        <span className="badge badge-overdue">
                          <AlertCircle size={12} /> Overdue
                        </span>
                      )}
                    </div>

                    {task.description && (
                      <p
                        style={{
                          marginTop: '8px',
                          color: 'var(--text-secondary)',
                          fontSize: '0.88rem',
                        }}
                      >
                        {task.description}
                      </p>
                    )}

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '16px',
                        marginTop: '10px',
                        fontSize: '0.8rem',
                        color: 'var(--text-muted)',
                      }}
                    >
                      <span>Subject: {task.subject || 'General'}</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <Calendar size={13} />
                        Due: {new Date(task.deadline).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleQuickComplete(task)}
                      title={
                        task.status === 'Completed' ? 'Mark as Pending' : 'Mark as Completed'
                      }
                    >
                      <CheckCircle2 size={15} />
                      <span>{task.status === 'Completed' ? 'Reopen' : 'Complete'}</span>
                    </button>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        setEditingTask(task);
                        setModalOpen(true);
                      }}
                    >
                      <Edit3 size={15} />
                    </button>
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => handleDelete(task._id)}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <TaskModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingTask(null);
        }}
        onSave={handleSaveTask}
        initialTask={editingTask}
      />
    </div>
  );
};

export default TasksPage;

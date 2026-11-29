const Task = require('../models/Task');

const buildProductivitySeries = (tasks) => {
  const now = new Date();
  const weeklyMap = {};
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    weeklyMap[key] = {
      label: d.toLocaleDateString('en-US', { weekday: 'short' }),
      date: key,
      completed: 0,
      created: 0,
    };
  }

  tasks.forEach((t) => {
    const createdKey = new Date(t.createdAt).toISOString().slice(0, 10);
    if (weeklyMap[createdKey]) weeklyMap[createdKey].created += 1;
    if (t.completedAt) {
      const compKey = new Date(t.completedAt).toISOString().slice(0, 10);
      if (weeklyMap[compKey]) weeklyMap[compKey].completed += 1;
    }
  });

  // Monthly (last 4 weeks)
  const monthlyProductivity = [];
  for (let w = 3; w >= 0; w -= 1) {
    const end = new Date(now.getTime() - w * 7 * 86400000);
    const start = new Date(end.getTime() - 7 * 86400000);
    const completed = tasks.filter(
      (t) => t.completedAt && new Date(t.completedAt) >= start && new Date(t.completedAt) <= end
    ).length;
    const created = tasks.filter(
      (t) => new Date(t.createdAt) >= start && new Date(t.createdAt) <= end
    ).length;
    monthlyProductivity.push({
      label: `Week ${4 - w}`,
      completed,
      created,
    });
  }

  return {
    weeklyProductivity: Object.values(weeklyMap),
    monthlyProductivity,
  };
};

const computeStats = (tasks) => {
  const now = new Date();
  const total = tasks.length;
  const pending = tasks.filter((t) => t.status === 'Pending').length;
  const inProgress = tasks.filter((t) => t.status === 'In Progress').length;
  const completed = tasks.filter((t) => t.status === 'Completed').length;
  const overdueTasks = tasks.filter(
    (t) => t.status !== 'Completed' && new Date(t.deadline) < now
  );
  const overdue = overdueTasks.length;
  const completionPercentage = total > 0 ? Math.round((completed / total) * 100) : 0;

  const completedWithTime = tasks.filter((t) => t.status === 'Completed');
  const onTimeCompleted = completedWithTime.filter(
    (t) => !t.completedAt || new Date(t.completedAt) <= new Date(t.deadline)
  ).length;
  const onTimeRate = completedWithTime.length > 0
    ? Math.round((onTimeCompleted / completedWithTime.length) * 100)
    : 0;

  const byPriority = {
    High: tasks.filter((t) => t.priority === 'High').length,
    Medium: tasks.filter((t) => t.priority === 'Medium').length,
    Low: tasks.filter((t) => t.priority === 'Low').length,
  };

  const byStatus = {
    Pending: pending,
    'In Progress': inProgress,
    Completed: completed,
  };

  const { weeklyProductivity, monthlyProductivity } = buildProductivitySeries(tasks);

  return {
    total,
    pending,
    inProgress,
    completed,
    overdue,
    completionPercentage,
    onTimeRate,
    byPriority,
    byStatus,
    weeklyProductivity,
    monthlyProductivity,
    overdueTasks: overdueTasks.map((t) => ({
      _id: t._id,
      title: t.title,
      subject: t.subject,
      priority: t.priority,
      status: t.status,
      deadline: t.deadline,
    })),
  };
};

const getTasks = async (req, res, next) => {
  try {
    const { search, status, priority, overdue, sortBy } = req.query;
    const filter = { user: req.user._id };

    if (status && status !== 'All') filter.status = status;
    if (priority && priority !== 'All') filter.priority = priority;

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ title: regex }, { description: regex }, { subject: regex }];
    }

    if (overdue === 'true') {
      filter.status = { $ne: 'Completed' };
      filter.deadline = { $lt: new Date() };
    }

    let sortOption = { deadline: 1, createdAt: -1 };
    if (sortBy === 'newest') sortOption = { createdAt: -1 };
    if (sortBy === 'priority') sortOption = { priority: 1, deadline: 1 };

    const tasks = await Task.find(filter).sort(sortOption);
    const allUserTasks = await Task.find({ user: req.user._id });
    const stats = computeStats(allUserTasks);

    res.json({
      success: true,
      count: tasks.length,
      tasks,
      stats,
    });
  } catch (error) {
    next(error);
  }
};

const getTaskById = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      res.status(404);
      return next(new Error('Task not found'));
    }
    if (task.user.toString() !== req.user._id.toString()) {
      res.status(403);
      return next(new Error('Not authorized to access this task'));
    }
    res.json({ success: true, task });
  } catch (error) {
    next(error);
  }
};

const createTask = async (req, res, next) => {
  try {
    const { title, description, subject, priority, status, deadline } = req.body;

    if (!title || !title.trim()) {
      res.status(400);
      return next(new Error('Task title is required'));
    }

    if (!deadline) {
      res.status(400);
      return next(new Error('Task deadline is required'));
    }

    const parsedDeadline = new Date(deadline);
    if (Number.isNaN(parsedDeadline.getTime())) {
      res.status(400);
      return next(new Error('Invalid deadline date format'));
    }

    const task = await Task.create({
      user: req.user._id,
      title: title.trim(),
      description: description ? description.trim() : '',
      subject: subject ? subject.trim() : 'General',
      priority: priority || 'Medium',
      status: status || 'Pending',
      deadline: parsedDeadline,
      completedAt: status === 'Completed' ? new Date() : null,
    });

    res.status(201).json({
      success: true,
      message: 'Task created successfully',
      task,
    });
  } catch (error) {
    next(error);
  }
};

const updateTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      res.status(404);
      return next(new Error('Task not found'));
    }

    if (task.user.toString() !== req.user._id.toString()) {
      res.status(403);
      return next(new Error('Not authorized to update this task'));
    }

    const { title, description, subject, priority, status, deadline } = req.body;

    if (title !== undefined) {
      if (!title.trim()) {
        res.status(400);
        return next(new Error('Task title cannot be empty'));
      }
      task.title = title.trim();
    }
    if (description !== undefined) task.description = description.trim();
    if (subject !== undefined) task.subject = subject.trim() || 'General';
    if (priority !== undefined) task.priority = priority;
    if (deadline !== undefined) {
      const parsed = new Date(deadline);
      if (Number.isNaN(parsed.getTime())) {
        res.status(400);
        return next(new Error('Invalid deadline date format'));
      }
      task.deadline = parsed;
    }
    if (status !== undefined) {
      task.status = status;
      task.completedAt = status === 'Completed' ? (task.completedAt || new Date()) : null;
    }

    const updatedTask = await task.save();

    res.json({
      success: true,
      message: 'Task updated successfully',
      task: updatedTask,
    });
  } catch (error) {
    next(error);
  }
};

const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      res.status(404);
      return next(new Error('Task not found'));
    }

    if (task.user.toString() !== req.user._id.toString()) {
      res.status(403);
      return next(new Error('Not authorized to delete this task'));
    }

    await task.deleteOne();

    res.json({
      success: true,
      message: 'Task deleted successfully',
      id: req.params.id,
    });
  } catch (error) {
    next(error);
  }
};

const getDashboardStats = async (req, res, next) => {
  try {
    const tasks = await Task.find({ user: req.user._id }).sort({ deadline: 1 });
    const stats = computeStats(tasks);

    const now = new Date();
    const next7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const upcomingDeadlines = tasks
      .filter((t) => t.status !== 'Completed' && new Date(t.deadline) >= now && new Date(t.deadline) <= next7Days)
      .slice(0, 5);

    res.json({
      success: true,
      stats: {
        ...stats,
        upcomingDeadlines,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
  getDashboardStats,
  computeStats,
};

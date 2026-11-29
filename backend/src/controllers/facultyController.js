const User = require('../models/User');
const Task = require('../models/Task');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const { computeStats } = require('./taskController');
const { formatUserResponse } = require('./authController');
const { addLog } = require('../services/logService');

const calculateStudentMetrics = (student, tasks) => {
  const stats = computeStats(tasks);
  // Consistency: distinct days with completed tasks in last 30 days
  const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000);
  const activeDays = new Set(
    tasks
      .filter((t) => t.completedAt && new Date(t.completedAt) >= thirtyDaysAgo)
      .map((t) => new Date(t.completedAt).toISOString().slice(0, 10))
  ).size;
  const consistencyScore = Math.min(100, activeDays * 15);
  const performanceScore = stats.total > 0
    ? Math.round(stats.completionPercentage * 0.5 + stats.onTimeRate * 0.3 + consistencyScore * 0.2)
    : 0;

  return {
    id: student._id,
    name: student.name,
    email: student.email,
    studentId: student.studentId || 'N/A',
    department: student.department,
    semester: student.semester,
    isActive: student.isActive !== false,
    registeredAt: student.createdAt,
    lastActive: student.lastActive || student.updatedAt,
    totalTasks: stats.total,
    completedTasks: stats.completed,
    pendingTasks: stats.pending + stats.inProgress,
    overdueTasks: stats.overdue,
    completionPercentage: stats.completionPercentage,
    onTimeRate: stats.onTimeRate,
    consistencyScore,
    performanceScore,
    stats,
  };
};

// @desc    Teacher/Admin Overview Dashboard
// @route   GET /api/faculty/overview
// @access  TEACHER, ADMIN
const getFacultyOverview = async (req, res, next) => {
  try {
    const [students, allTasks, assignments] = await Promise.all([
      User.find({ role: 'STUDENT' }).select('-password'),
      Task.find({}),
      Assignment.find({}),
    ]);

    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 86400000);
    const activeStudents = students.filter(
      (s) => s.isActive !== false && new Date(s.lastActive || s.updatedAt) >= sevenDaysAgo
    ).length;

    const totalCompleted = allTasks.filter((t) => t.status === 'Completed').length;
    const totalPending = allTasks.filter((t) => t.status !== 'Completed').length;
    const totalOverdue = allTasks.filter(
      (t) => t.status !== 'Completed' && new Date(t.deadline) < now
    ).length;

    const classCompletionRate = allTasks.length > 0
      ? Math.round((totalCompleted / allTasks.length) * 100)
      : 0;

    const studentPerformances = students.map((st) => {
      const stTasks = allTasks.filter((t) => t.user.toString() === st._id.toString());
      return calculateStudentMetrics(st, stTasks);
    });

    const avgStudentPerformance = studentPerformances.length > 0
      ? Math.round(
          studentPerformances.reduce((acc, s) => acc + s.performanceScore, 0) /
            studentPerformances.length
        )
      : 0;

    res.json({
      success: true,
      overview: {
        totalRegisteredStudents: students.length,
        totalActiveStudents: activeStudents,
        totalAssignments: assignments.length,
        totalTasks: allTasks.length,
        totalCompletedTasks: totalCompleted,
        totalPendingTasks: totalPending,
        totalOverdueTasks: totalOverdue,
        overallClassCompletionRate: classCompletionRate,
        averageStudentPerformance: avgStudentPerformance,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all students with aggregated task metrics
// @route   GET /api/students
// @access  TEACHER, ADMIN
const getStudentsList = async (req, res, next) => {
  try {
    const { search, department, semester } = req.query;
    const filter = { role: 'STUDENT' };

    if (department && department !== 'All') filter.department = department;
    if (semester && semester !== 'All') filter.semester = semester;
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ name: regex }, { email: regex }, { studentId: regex }];
    }

    const students = await User.find(filter).select('-password').sort({ createdAt: -1 });
    const studentIds = students.map((s) => s._id);
    const tasks = await Task.find({ user: { $in: studentIds } });

    const data = students.map((st) => {
      const stTasks = tasks.filter((t) => t.user.toString() === st._id.toString());
      const metrics = calculateStudentMetrics(st, stTasks);
      delete metrics.stats;
      return metrics;
    });

    res.json({
      success: true,
      count: data.length,
      students: data,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get detailed performance for a specific student (or self)
// @route   GET /api/performance/me  OR  GET /api/performance/student/:id
// @access  Private (Student self only, Teacher/Admin any student)
const getStudentPerformance = async (req, res, next) => {
  try {
    const targetId = req.params.id || req.user._id.toString();

    if (req.user.role === 'STUDENT' && targetId !== req.user._id.toString()) {
      res.status(403);
      return next(new Error('Students can only view their own performance'));
    }

    const student = await User.findById(targetId).select('-password');
    if (!student) {
      res.status(404);
      return next(new Error('Student not found'));
    }

    const [tasks, submissions] = await Promise.all([
      Task.find({ user: targetId }).sort({ deadline: -1 }),
      Submission.find({ student: targetId }).populate('assignment', 'title subject deadline priority maxScore'),
    ]);

    const metrics = calculateStudentMetrics(student, tasks);

    res.json({
      success: true,
      student: formatUserResponse(student),
      performance: metrics,
      tasks,
      submissions,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Class performance analytics & transparent leaderboard
// @route   GET /api/performance/analytics
// @access  TEACHER, ADMIN
const getClassAnalytics = async (req, res, next) => {
  try {
    const { department } = req.query;
    const studentFilter = { role: 'STUDENT' };
    if (department && department !== 'All') studentFilter.department = department;

    const students = await User.find(studentFilter).select('-password');
    const studentIds = students.map((s) => s._id);
    const tasks = await Task.find({ user: { $in: studentIds } });

    const studentWise = students.map((st) => {
      const stTasks = tasks.filter((t) => t.user.toString() === st._id.toString());
      const m = calculateStudentMetrics(st, stTasks);
      delete m.stats;
      return m;
    });

    const leaderboard = [...studentWise]
      .sort((a, b) => {
        if (b.performanceScore !== a.performanceScore) return b.performanceScore - a.performanceScore;
        if (b.completionPercentage !== a.completionPercentage) return b.completionPercentage - a.completionPercentage;
        return b.completedTasks - a.completedTasks;
      })
      .map((s, idx) => ({ rank: idx + 1, ...s }));

    const classStats = computeStats(tasks);

    res.json({
      success: true,
      analytics: {
        studentWise,
        leaderboard,
        weeklyClassPerformance: classStats.weeklyProductivity,
        monthlyClassPerformance: classStats.monthlyProductivity,
        byStatus: classStats.byStatus,
        byPriority: classStats.byPriority,
        overdueCount: classStats.overdue,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create an assignment (Teacher/Admin) & push to students
// @route   POST /api/assignments
// @access  TEACHER, ADMIN
const createAssignment = async (req, res, next) => {
  try {
    const { title, description, subject, priority, deadline, assignedTo, assignToAll, maxScore } = req.body;

    if (!title || !deadline) {
      res.status(400);
      return next(new Error('Assignment title and deadline are required'));
    }

    let targetStudents = [];
    if (assignToAll) {
      targetStudents = await User.find({ role: 'STUDENT', isActive: true }).select('_id');
    } else if (Array.isArray(assignedTo) && assignedTo.length > 0) {
      targetStudents = await User.find({ _id: { $in: assignedTo }, role: 'STUDENT' }).select('_id');
    }

    const targetIds = targetStudents.map((s) => s._id);

    const assignment = await Assignment.create({
      title: title.trim(),
      description: description ? description.trim() : '',
      subject: subject ? subject.trim() : 'Computer Science',
      priority: priority || 'Medium',
      deadline: new Date(deadline),
      createdBy: req.user._id,
      assignedTo: targetIds,
      assignToAll: Boolean(assignToAll),
      maxScore: maxScore || 100,
    });

    // Create synced Task & Submission for each assigned student
    if (targetIds.length > 0) {
      const taskDocs = targetIds.map((studentId) => ({
        user: studentId,
        assignment: assignment._id,
        assignedBy: req.user._id,
        title: `[Assignment] ${assignment.title}`,
        description: assignment.description,
        subject: assignment.subject,
        priority: assignment.priority,
        status: 'Pending',
        deadline: assignment.deadline,
      }));
      await Task.insertMany(taskDocs);

      const submissionDocs = targetIds.map((studentId) => ({
        assignment: assignment._id,
        student: studentId,
        status: 'Pending',
      }));
      await Submission.insertMany(submissionDocs);
    }

    addLog('INFO', 'SYSTEM', `Assignment "${assignment.title}" created by ${req.user.email} for ${targetIds.length} student(s)`);

    res.status(201).json({
      success: true,
      message: `Assignment created and distributed to ${targetIds.length} student(s)`,
      assignment,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get assignments (Student sees assigned ones; Teacher/Admin sees all)
// @route   GET /api/assignments
// @access  Private
const getAssignments = async (req, res, next) => {
  try {
    if (req.user.role === 'STUDENT') {
      const assignments = await Assignment.find({
        $or: [{ assignToAll: true }, { assignedTo: req.user._id }],
        status: 'Active',
      })
        .populate('createdBy', 'name email')
        .sort({ deadline: 1 });

      const submissions = await Submission.find({ student: req.user._id });
      const subMap = {};
      submissions.forEach((s) => {
        subMap[s.assignment.toString()] = s;
      });

      const enriched = assignments.map((a) => ({
        ...a.toObject(),
        mySubmission: subMap[a._id.toString()] || null,
      }));

      return res.json({ success: true, assignments: enriched });
    }

    const assignments = await Assignment.find({})
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });

    const allSubs = await Submission.find({}).populate('student', 'name email studentId');
    const enriched = assignments.map((a) => {
      const subs = allSubs.filter((s) => s.assignment.toString() === a._id.toString());
      return {
        ...a.toObject(),
        submissions: subs,
        submittedCount: subs.filter((s) => s.status === 'Submitted' || s.status === 'Reviewed').length,
        totalAssigned: subs.length,
      };
    });

    res.json({ success: true, assignments: enriched });
  } catch (error) {
    next(error);
  }
};

// @desc    Student submits an assignment
// @route   POST /api/assignments/:id/submit
// @access  STUDENT
const submitAssignment = async (req, res, next) => {
  try {
    const { submissionText, submissionLink } = req.body;
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) {
      res.status(404);
      return next(new Error('Assignment not found'));
    }

    const submission = await Submission.findOneAndUpdate(
      { assignment: assignment._id, student: req.user._id },
      {
        status: 'Submitted',
        submissionText: submissionText || '',
        submissionLink: submissionLink || '',
        submittedAt: new Date(),
      },
      { new: true, upsert: true }
    );

    // Sync corresponding Task status to Completed
    await Task.updateOne(
      { user: req.user._id, assignment: assignment._id },
      { $set: { status: 'Completed', completedAt: new Date() } }
    );

    res.json({
      success: true,
      message: 'Assignment submitted successfully',
      submission,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Teacher/Admin reviews & grades a student submission
// @route   PUT /api/assignments/submissions/:submissionId/review
// @access  TEACHER, ADMIN
const reviewSubmission = async (req, res, next) => {
  try {
    const { grade, feedback } = req.body;
    const submission = await Submission.findById(req.params.submissionId);
    if (!submission) {
      res.status(404);
      return next(new Error('Submission not found'));
    }

    submission.status = 'Reviewed';
    if (grade !== undefined) submission.grade = Number(grade);
    if (feedback !== undefined) submission.feedback = feedback;
    submission.reviewedBy = req.user._id;
    submission.reviewedAt = new Date();

    await submission.save();
    res.json({ success: true, message: 'Submission reviewed', submission });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin User Management (List, Create Teacher/Student/Admin, Toggle Active)
// @route   GET /api/admin/users | POST /api/admin/users | PATCH /api/admin/users/:id
// @access  ADMIN
const getAllUsers = async (req, res, next) => {
  try {
    const { role } = req.query;
    const filter = role && role !== 'All' ? { role } : {};
    const users = await User.find(filter).select('-password').sort({ createdAt: -1 });
    res.json({ success: true, count: users.length, users: users.map(formatUserResponse) });
  } catch (error) {
    next(error);
  }
};

const createUserByAdmin = async (req, res, next) => {
  try {
    const { name, email, password, role, studentId, employeeId, department, semester } = req.body;
    if (!name || !email || !password || !role) {
      res.status(400);
      return next(new Error('Name, email, password, and role are required'));
    }
    if (!['STUDENT', 'TEACHER', 'ADMIN'].includes(role)) {
      res.status(400);
      return next(new Error('Invalid role'));
    }
    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      res.status(409);
      return next(new Error('Email already exists'));
    }
    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      role,
      studentId: studentId || '',
      employeeId: employeeId || '',
      department: department || 'Computer Science',
      semester: semester || (role === 'STUDENT' ? 'Semester 6' : 'Faculty'),
    });
    addLog('SUCCESS', 'AUTH', `Admin ${req.user.email} created ${role} account: ${user.email}`);
    res.status(201).json({ success: true, user: formatUserResponse(user) });
  } catch (error) {
    next(error);
  }
};

const updateUserByAdmin = async (req, res, next) => {
  try {
    const { isActive, role, department, semester } = req.body;
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      res.status(404);
      return next(new Error('User not found'));
    }
    if (isActive !== undefined) user.isActive = Boolean(isActive);
    if (role && ['STUDENT', 'TEACHER', 'ADMIN'].includes(role)) user.role = role;
    if (department !== undefined) user.department = department;
    if (semester !== undefined) user.semester = semester;
    await user.save();
    res.json({ success: true, user: formatUserResponse(user) });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getFacultyOverview,
  getStudentsList,
  getStudentPerformance,
  getClassAnalytics,
  createAssignment,
  getAssignments,
  submitAssignment,
  reviewSubmission,
  getAllUsers,
  createUserByAdmin,
  updateUserByAdmin,
  calculateStudentMetrics,
};

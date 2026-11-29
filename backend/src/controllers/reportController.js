const path = require('path');
const PDFDocument = require(path.join(__dirname, '../../node_modules/pdfkit/js/pdfkit.standalone.js'));
const User = require('../models/User');
const Task = require('../models/Task');
const { calculateStudentMetrics } = require('./facultyController');

const filterTasksByPeriod = (tasks, period) => {
  if (!period || period === 'all') return tasks;
  const days = period === 'weekly' ? 7 : period === 'monthly' ? 30 : 0;
  if (!days) return tasks;
  const cutoff = new Date(Date.now() - days * 86400000);
  return tasks.filter((t) => new Date(t.createdAt) >= cutoff || new Date(t.deadline) >= cutoff);
};

// @desc    Generate Individual Student Report (PDF or CSV)
// @route   GET /api/reports/student/:id?format=pdf|csv&period=all|weekly|monthly
// @access  TEACHER, ADMIN (or STUDENT for own ID)
const generateStudentReport = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { format = 'pdf', period = 'all' } = req.query;

    if (req.user.role === 'STUDENT' && req.user._id.toString() !== id) {
      res.status(403);
      return next(new Error('Access denied: cannot export another student report'));
    }

    const student = await User.findById(id).select('-password');
    if (!student) {
      res.status(404);
      return next(new Error('Student not found'));
    }

    const allTasks = await Task.find({ user: id }).sort({ deadline: 1 });
    const tasks = filterTasksByPeriod(allTasks, period);
    const metrics = calculateStudentMetrics(student, tasks);

    if (format === 'csv') {
      const headers = ['Task Title', 'Subject', 'Priority', 'Status', 'Deadline', 'Completed At'];
      const rows = tasks.map((t) => [
        `"${(t.title || '').replace(/"/g, '""')}"`,
        `"${(t.subject || '').replace(/"/g, '""')}"`,
        t.priority,
        t.status,
        new Date(t.deadline).toISOString(),
        t.completedAt ? new Date(t.completedAt).toISOString() : 'N/A',
      ]);
      const csv = [
        `Student Name,${student.name}`,
        `Student ID,${student.studentId || 'N/A'}`,
        `Completion Rate,${metrics.completionPercentage}%`,
        `On-Time Rate,${metrics.onTimeRate}%`,
        '',
        headers.join(','),
        ...rows.map((r) => r.join(',')),
      ].join('\n');

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="student-report-${student.studentId || id}.csv"`);
      return res.send(csv);
    }

    // PDF Generation
    const doc = new PDFDocument({ margin: 50 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="student-report-${student.studentId || id}.pdf"`);
    doc.pipe(res);

    doc.fontSize(20).text('TaskFlow - Student Performance Report', { align: 'center' });
    doc.moveDown(0.5);
    doc.fontSize(10).fillColor('#64748b').text(`Generated: ${new Date().toLocaleString()} | Period: ${period.toUpperCase()}`, { align: 'center' });
    doc.moveDown(1.2);

    doc.fillColor('#0f172a').fontSize(13).text('Student Profile');
    doc.fontSize(10)
      .text(`Name: ${student.name}`)
      .text(`Email: ${student.email}`)
      .text(`Student ID: ${student.studentId || 'N/A'} | Department: ${student.department} | ${student.semester}`);
    doc.moveDown(1);

    doc.fontSize(13).text('Performance Summary');
    doc.fontSize(10)
      .text(`Total Tasks: ${metrics.totalTasks} | Completed: ${metrics.completedTasks} | Pending: ${metrics.pendingTasks} | Overdue: ${metrics.overdueTasks}`)
      .text(`Completion Rate: ${metrics.completionPercentage}% | On-Time Rate: ${metrics.onTimeRate}% | Overall Score: ${metrics.performanceScore}/100`);
    doc.moveDown(1);

    doc.fontSize(13).text('Task Breakdown');
    doc.moveDown(0.4);
    if (tasks.length === 0) {
      doc.fontSize(10).text('No tasks recorded for this period.');
    } else {
      tasks.forEach((t, i) => {
        doc.fontSize(9.5).text(
          `${i + 1}. [${t.status}] ${t.title} (${t.priority} | ${t.subject}) — Due: ${new Date(t.deadline).toLocaleDateString()}`
        );
      });
    }

    doc.end();
  } catch (error) {
    next(error);
  }
};

// @desc    Generate Complete Class Report (PDF or CSV)
// @route   GET /api/reports/class?format=pdf|csv&period=all|weekly|monthly
// @access  TEACHER, ADMIN
const generateClassReport = async (req, res, next) => {
  try {
    const { format = 'pdf', period = 'all' } = req.query;
    const students = await User.find({ role: 'STUDENT' }).select('-password').sort({ name: 1 });
    const allTasks = await Task.find({});
    const filteredTasks = filterTasksByPeriod(allTasks, period);

    const rows = students.map((st) => {
      const stTasks = filteredTasks.filter((t) => t.user.toString() === st._id.toString());
      return calculateStudentMetrics(st, stTasks);
    });

    if (format === 'csv') {
      const headers = [
        'Student ID',
        'Name',
        'Email',
        'Department',
        'Total Tasks',
        'Completed',
        'Pending',
        'Overdue',
        'Completion %',
        'On-Time %',
        'Performance Score',
      ];
      const csvRows = rows.map((r) =>
        [
          `"${r.studentId}"`,
          `"${r.name.replace(/"/g, '""')}"`,
          r.email,
          `"${r.department}"`,
          r.totalTasks,
          r.completedTasks,
          r.pendingTasks,
          r.overdueTasks,
          r.completionPercentage,
          r.onTimeRate,
          r.performanceScore,
        ].join(',')
      );
      const csv = [headers.join(','), ...csvRows].join('\n');
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="class-report-${period}.csv"`);
      return res.send(csv);
    }

    const doc = new PDFDocument({ margin: 45 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="class-report-${period}.pdf"`);
    doc.pipe(res);

    doc.fontSize(20).text('TaskFlow - Class Performance Report', { align: 'center' });
    doc.moveDown(0.4);
    doc.fontSize(10).fillColor('#64748b').text(`Generated: ${new Date().toLocaleString()} | Period: ${period.toUpperCase()} | Total Students: ${rows.length}`, { align: 'center' });
    doc.moveDown(1.2);

    doc.fillColor('#0f172a').fontSize(12).text('Student Performance Summary');
    doc.moveDown(0.5);

    rows.forEach((r, idx) => {
      doc.fontSize(9.5).text(
        `${idx + 1}. ${r.name} (${r.studentId}) — Tasks: ${r.completedTasks}/${r.totalTasks} (${r.completionPercentage}%) | Overdue: ${r.overdueTasks} | On-Time: ${r.onTimeRate}% | Score: ${r.performanceScore}`
      );
      doc.moveDown(0.25);
    });

    doc.end();
  } catch (error) {
    next(error);
  }
};

module.exports = { generateStudentReport, generateClassReport };

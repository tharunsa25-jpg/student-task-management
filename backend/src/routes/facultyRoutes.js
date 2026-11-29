const express = require('express');
const {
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
} = require('../controllers/facultyController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

// Student & Faculty routes
router.get('/performance/me', getStudentPerformance);
router.get('/assignments', getAssignments);
router.post('/assignments/:id/submit', authorizeRoles('STUDENT'), submitAssignment);

// Teacher & Admin routes
router.get('/faculty/overview', authorizeRoles('TEACHER', 'ADMIN'), getFacultyOverview);
router.get('/students', authorizeRoles('TEACHER', 'ADMIN'), getStudentsList);
router.get('/performance/student/:id', authorizeRoles('TEACHER', 'ADMIN'), getStudentPerformance);
router.get('/performance/analytics', authorizeRoles('TEACHER', 'ADMIN'), getClassAnalytics);
router.post('/assignments', authorizeRoles('TEACHER', 'ADMIN'), createAssignment);
router.put('/assignments/submissions/:submissionId/review', authorizeRoles('TEACHER', 'ADMIN'), reviewSubmission);

// Admin-only user management
router.get('/admin/users', authorizeRoles('ADMIN'), getAllUsers);
router.post('/admin/users', authorizeRoles('ADMIN'), createUserByAdmin);
router.patch('/admin/users/:id', authorizeRoles('ADMIN'), updateUserByAdmin);

module.exports = router;

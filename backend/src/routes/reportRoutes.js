const express = require('express');
const { generateStudentReport, generateClassReport } = require('../controllers/reportController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/student/:id', generateStudentReport);
router.get('/class', authorizeRoles('TEACHER', 'ADMIN'), generateClassReport);

module.exports = router;

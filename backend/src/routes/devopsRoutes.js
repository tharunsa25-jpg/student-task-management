const express = require('express');
const { getHealth, getDevOpsStatus } = require('../controllers/devopsController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/health', getHealth);
router.get('/devops/status', protect, getDevOpsStatus);

module.exports = router;

const express = require('express');
const {
  getHealth,
  getMonitoringOverview,
  streamMonitoring,
  getApplicationLogs,
  getAlertsList,
  resolveAlert,
  handleDockerControl,
} = require('../controllers/monitoringController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/health', getHealth);
router.get('/monitoring/stream', streamMonitoring);
router.get('/monitoring/overview', protect, authorizeRoles('ADMIN'), getMonitoringOverview);
router.get('/devops/status', protect, authorizeRoles('ADMIN'), getMonitoringOverview);
router.get('/logs', protect, authorizeRoles('ADMIN'), getApplicationLogs);
router.get('/alerts', protect, authorizeRoles('ADMIN'), getAlertsList);
router.patch('/alerts/:id/resolve', protect, authorizeRoles('ADMIN'), resolveAlert);
router.post('/docker/containers/:id/:action', protect, authorizeRoles('ADMIN'), handleDockerControl);

module.exports = router;

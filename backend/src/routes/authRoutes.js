const express = require('express');
const {
  registerUser,
  loginUser,
  facultyLogin,
  getProfile,
  updateProfile,
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/faculty-login', facultyLogin);
router.route('/profile').get(protect, getProfile).put(protect, updateProfile);

module.exports = router;

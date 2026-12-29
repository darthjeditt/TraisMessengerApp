const express = require('express');
const users = require('../controllers/userController');
const { isAuthenticated } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/signup', users.registerUser);
router.post('/login', users.loginUser);
router.get('/me', isAuthenticated, users.getCurrentUser);
router.get('/', isAuthenticated, users.fetchUsers);

module.exports = router;

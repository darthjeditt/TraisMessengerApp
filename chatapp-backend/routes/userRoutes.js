const express = require('express');
const { rateLimit } = require('express-rate-limit');
const users = require('../controllers/userController');
const { isAuthenticated } = require('../middleware/authMiddleware');

const router = express.Router();

// Slows down password guessing. Counted per address, and successful logins don't count.
const limitAttempts = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    skipSuccessfulRequests: true,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { message: 'Too many attempts. Try again in 15 minutes.' }
});

router.post('/signup', limitAttempts, users.registerUser);
router.post('/login', limitAttempts, users.loginUser);
router.get('/me', isAuthenticated, users.getCurrentUser);
router.get('/', isAuthenticated, users.fetchUsers);

module.exports = router;

const express = require('express');
const chat = require('../controllers/chatController');

const router = express.Router();

router.post('/messages', chat.sendMessage);
router.get('/history/:userId', chat.fetchChatHistory);

module.exports = router;

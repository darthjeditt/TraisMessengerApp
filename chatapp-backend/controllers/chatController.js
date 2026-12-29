const mongoose = require('mongoose');
const Message = require('../models/msgModel');
const User = require('../models/userModel');

/** Finds the other person in a conversation, or replies with 404. */
const findOther = async (id, res) => {
    const other = mongoose.isValidObjectId(id) && (await User.exists({ _id: id }));
    if (!other) res.status(404).json({ message: 'User not found.' });
    return other;
};

/** Saves a message and pushes it to the two people in the conversation. */
exports.sendMessage = async (req, res) => {
    const { content, receiver } = req.body ?? {};
    if (!(await findOther(receiver, res))) return;

    // The sender comes from the token, so nobody can write as someone else.
    const message = await Message.create({
        content,
        sender: req.userId,
        receiver
    });
    req.app.get('io').to(req.userId).to(receiver).emit('message', message);
    res.status(201).json(message);
};

/** The latest 100 messages between the logged-in user and one other person, oldest first. */
exports.fetchChatHistory = async (req, res) => {
    const { userId: other } = req.params;
    if (!(await findOther(other, res))) return;

    const messages = await Message.find({
        $or: [
            { sender: req.userId, receiver: other },
            { sender: other, receiver: req.userId }
        ]
    })
        .sort({ timestamp: -1 })
        .limit(100);
    res.json(messages.reverse());
};

const bcrypt = require('bcryptjs');
const User = require('../models/userModel');
const { createToken } = require('../middleware/authMiddleware');

exports.registerUser = async (req, res) => {
    // Only these fields are copied, so a request can't set anything else.
    const { username, email, password } = req.body ?? {};
    const user = await User.create({ username, email, password });
    res.status(201).json({ token: createToken(user.id) });
};

exports.loginUser = async (req, res) => {
    const { username, password } = req.body ?? {};
    const user = await User.findOne({ username }).select('+password');
    if (!user || !(await bcrypt.compare(password, user.password))) {
        return res.status(401).json({ message: 'Incorrect username or password.' });
    }
    res.json({ token: createToken(user.id) });
};

exports.getCurrentUser = async (req, res) => {
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ message: 'User not found.' });
    res.json(user);
};

/** Everyone except the logged-in user. Emails stay private. */
exports.fetchUsers = async (req, res) => {
    res.json(
        await User.find({ _id: { $ne: req.userId } }, 'username online').sort('username')
    );
};

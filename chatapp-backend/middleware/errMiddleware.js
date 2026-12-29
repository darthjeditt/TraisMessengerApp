/** Turns errors into short JSON replies. Only unexpected ones are logged, and their details stay private. */
// eslint-disable-next-line no-unused-vars -- Express spots error handlers by their four arguments
const errorMiddleware = (err, req, res, next) => {
    if (err.name === 'ValidationError') {
        const [first] = Object.values(err.errors);
        return res.status(400).json({ message: first.message });
    }
    if (err.code === 11000) {
        return res
            .status(409)
            .json({ message: 'That username or email is already taken.' });
    }
    const status = err.status || 500;
    if (status >= 500) console.error(err);
    res.status(status).json({
        message: status >= 500 ? 'Something went wrong.' : err.message
    });
};

module.exports = errorMiddleware;

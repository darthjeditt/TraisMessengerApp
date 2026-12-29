const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config');

const createToken = (userId) =>
    jwt.sign({ id: userId }, jwtSecret, { algorithm: 'HS256', expiresIn: '24h' });

const readToken = (token) =>
    jwt.verify(token, jwtSecret, { algorithms: ['HS256'] }).id;

/** Lets a request through only with a valid token, and sets req.userId. */
const isAuthenticated = (req, res, next) => {
    try {
        const [type, token] = (req.get('Authorization') || '').split(' ');
        if (type !== 'Bearer') throw new Error('No bearer token');
        req.userId = readToken(token);
    } catch {
        return res.status(401).json({ message: 'Please log in.' });
    }
    next();
};

module.exports = { createToken, readToken, isAuthenticated };

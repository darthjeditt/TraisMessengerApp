// Every setting comes from the environment. See .env.example.
require('dotenv').config({ quiet: true });

if (!process.env.JWT_SECRET) {
    throw new Error(
        'JWT_SECRET is not set. Copy .env.example to .env, then run genSecret.js to make one.'
    );
}

module.exports = {
    port: process.env.PORT || 5000,
    mongoUrl: process.env.MONGO_URL || 'mongodb://localhost:27017/messenger',
    clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:3000',
    jwtSecret: process.env.JWT_SECRET
};

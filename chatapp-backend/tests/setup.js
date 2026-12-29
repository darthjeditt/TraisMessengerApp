// A separate database, so running the tests never touches real data.
process.env.JWT_SECRET = 'only-for-tests';
process.env.MONGO_URL =
    process.env.TEST_MONGO_URL || 'mongodb://localhost:27017/messenger-test';

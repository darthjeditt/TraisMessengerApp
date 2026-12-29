const mongoose = require('mongoose');

const { mongoUrl, port } = require('./config');
const { server } = require('./app');
const User = require('./models/userModel');

async function start() {
    await mongoose.connect(mongoUrl);
    // Nobody is connected yet, whatever was saved before the last shutdown.
    await User.updateMany({}, { online: false });
    server.listen(port, () => console.log(`Server running on port ${port}`));
}

start().catch((error) => {
    console.error('Could not start:', error.message);
    process.exit(1);
});

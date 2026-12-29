const mongoose = require('mongoose');

const userRef = {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
};

/** One message from one user to another. */
const messageSchema = new mongoose.Schema({
    content: {
        type: String,
        trim: true,
        required: [true, 'Message content is required'],
        maxlength: [2000, 'Messages can be up to 2000 characters']
    },
    sender: userRef,
    receiver: userRef,
    timestamp: { type: Date, default: Date.now }
});

// Matches how a conversation is read: both people, in time order.
messageSchema.index({ sender: 1, receiver: 1, timestamp: 1 });

module.exports = mongoose.model('Message', messageSchema);

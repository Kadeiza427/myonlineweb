const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
    name:      String,
    email:     { type: String, lowercase: true, trim: true },
    text:      { type: String, required: true },
    reply:     { type: String, default: '' },
    isSystem:  { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Message', messageSchema);

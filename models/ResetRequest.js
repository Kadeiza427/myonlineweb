const mongoose = require('mongoose');

const resetRequestSchema = new mongoose.Schema({
    email:       { type: String, required: true, lowercase: true, trim: true },
    name:        String,
    status:      { type: String, enum: ['pending','approved'], default: 'pending' },
    newPassword: { type: String, default: '' },
    date:        { type: Date, default: Date.now }
});

module.exports = mongoose.model('ResetRequest', resetRequestSchema);

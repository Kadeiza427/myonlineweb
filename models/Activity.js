const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema({
    name:   String,
    email:  { type: String, lowercase: true, trim: true },
    action: { type: String, default: 'login' },
    detail: { type: String, default: '' },
    time:   { type: Date, default: Date.now }
});

module.exports = mongoose.model('Activity', activitySchema);

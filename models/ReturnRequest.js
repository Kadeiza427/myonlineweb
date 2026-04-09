const mongoose = require('mongoose');

const returnRequestSchema = new mongoose.Schema({
    email:        { type: String, required: true, lowercase: true, trim: true },
    name:         String,
    product:      { type: String, required: true },
    reason:       { type: String, required: true },
    customReason: { type: String, default: '' },
    status:       { type: String, enum: ['pending','approved','rejected'], default: 'pending' },
    date:         { type: Date, default: Date.now }
});

module.exports = mongoose.model('ReturnRequest', returnRequestSchema);

const mongoose = require('mongoose');

const adminSchema = new mongoose.Schema({
    username:  { type: String, required: true, unique: true, trim: true },
    password:  { type: String, required: true },
    role:      { type: String, enum: ['admin','superadmin'], default: 'admin' },
    status:    { type: String, enum: ['pending','approved','rejected'], default: 'pending' },
    email:     { type: String, default: '', lowercase: true, trim: true },
    phone:     { type: String, default: '' },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Admin', adminSchema);

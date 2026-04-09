const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
    user:         {
        name:  String,
        email: { type: String, lowercase: true, trim: true },
        phone: String
    },
    items:        [{ name: String, qty: Number, price: Number }],
    total:        { type: Number, required: true },
    pickup:       String,
    payment:      String,
    status:       { type: String, enum: ['pending','confirmed','approved','delivered','cancelled'], default: 'pending' },
    deliveryDate: { type: String, default: '' },
    adminNote:    { type: String, default: '' },
    createdAt:    { type: Date, default: Date.now }
});

module.exports = mongoose.model('Order', orderSchema);

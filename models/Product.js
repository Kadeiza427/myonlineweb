const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
    name:          { type: String, required: true, unique: true },
    price:         { type: Number, required: true },
    originalPrice: Number,
    image:         String,
    images:        [String],
    category:      { type: String, required: true },
    functions:     String,
    warranty:      String,
    available:     { type: Boolean, default: true }
});

module.exports = mongoose.model('Product', productSchema);

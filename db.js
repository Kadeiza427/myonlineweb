const mongoose = require('mongoose');

let dbAvailable = false;

async function connectDB() {
    const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/myonlinemall';
    try {
        await mongoose.connect(uri);
        dbAvailable = true;
        console.log('Connected to MongoDB:', uri);

        mongoose.connection.on('disconnected', () => {
            dbAvailable = false;
            console.warn('MongoDB disconnected — switching to in-memory fallback.');
        });
        mongoose.connection.on('reconnected', () => {
            dbAvailable = true;
            console.log('MongoDB reconnected.');
        });
    } catch (err) {
        dbAvailable = false;
        console.error('MongoDB unavailable — running with in-memory fallback.');
    }
}

function isDBAvailable() { return dbAvailable; }

module.exports = { connectDB, isDBAvailable };

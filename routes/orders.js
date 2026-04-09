const router   = require('express').Router();
const Order    = require('../models/Order');
const { isDBAvailable }      = require('../db');
const { notifyDelivery, notifyCancellation } = require('../services/notify');

// Place order
router.post('/', async (req, res) => {
    const { user, items, total, pickup, payment } = req.body;
    if (!user || !items || !total) return res.status(400).json({ error: 'Missing fields.' });
    try {
        if (isDBAvailable()) {
            const order = await Order.create({ user, items, total, pickup, payment });
            return res.json({ ok: true, orderId: order._id });
        }
        // fallback: in-memory
        const order = { id: Date.now(), user, items, total, pickup, payment, status: 'pending', deliveryDate: '', adminNote: '', createdAt: new Date().toISOString() };
        req.app.locals.orders.unshift(order);
        res.json({ ok: true, orderId: order.id });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// User: get own orders
router.get('/my', async (req, res) => {
    const email = (req.query.email || '').toLowerCase().trim();
    if (!email) return res.status(400).json({ error: 'email required.' });
    try {
        if (isDBAvailable()) {
            const orders = await Order.find({ 'user.email': email }).sort({ createdAt: -1 }).lean();
            return res.json(orders.map(o => ({ ...o, id: o._id })));
        }
        res.json(req.app.locals.orders.filter(o => (o.user?.email || '').toLowerCase() === email));
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// User: cancel own pending order
router.post('/cancel', async (req, res) => {
    const { orderId, email } = req.body;
    if (!orderId || !email) return res.status(400).json({ error: 'Missing fields.' });
    try {
        if (isDBAvailable()) {
            const o = await Order.findOne({ _id: orderId, 'user.email': email.toLowerCase() });
            if (!o) return res.status(404).json({ error: 'Order not found.' });
            if (o.status !== 'pending') return res.status(400).json({ error: 'Only pending orders can be cancelled.' });
            o.status = 'cancelled';
            await o.save();
            await notifyCancellation(o, 'approved');
            return res.json({ ok: true });
        }
        // fallback
        const o = req.app.locals.orders.find(o => String(o.id) === String(orderId) && (o.user?.email || '').toLowerCase() === email.toLowerCase());
        if (!o) return res.status(404).json({ error: 'Order not found.' });
        if (o.status !== 'pending') return res.status(400).json({ error: 'Only pending orders can be cancelled.' });
        o.status = 'cancelled';
        await notifyCancellation(o, 'approved');
        res.json({ ok: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;

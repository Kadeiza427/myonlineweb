const router       = require('express').Router();
const bcrypt       = require('bcryptjs');
const Admin        = require('../models/Admin');
const User         = require('../models/User');
const Order        = require('../models/Order');
const Message      = require('../models/Message');
const ReturnRequest= require('../models/ReturnRequest');
const Activity     = require('../models/Activity');
const ResetRequest = require('../models/ResetRequest');
const Product      = require('../models/Product');
const fallback     = require('../data/products');
const { requireAdmin, requireSuperadmin } = require('../middleware/auth');
const { notifyDelivery, notifyCancellation, notifyAdminApproval } = require('../services/notify');
const { isDBAvailable } = require('../db');
const {
    applyProductOverrides,
    availabilityOverrides,
    priceOverrides,
    deletedProductNames
} = require('./products');

const MAX_ADMINS = 5;

// ── Auth ──
router.post('/login', async (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ ok: false, error: 'Username and password required.' });
    try {
        let admin;
        if (isDBAvailable()) {
            admin = await Admin.findOne({ username: username.trim() });
        } else {
            admin = (req.app.locals.admins || []).find(a => a.username === username.trim());
        }
        if (!admin) return res.status(404).json({ ok: false, error: 'Admin account not found.' });
        if (admin.status === 'pending')  return res.status(403).json({ ok: false, error: 'Account pending approval.' });
        if (admin.status === 'rejected') return res.status(403).json({ ok: false, error: 'Account request was rejected.' });
        const match = await bcrypt.compare(password, admin.password);
        if (!match) return res.status(401).json({ ok: false, error: 'Incorrect password.' });
        res.json({ ok: true, username: admin.username, role: admin.role });
    } catch (err) {
        res.status(500).json({ ok: false, error: 'Server error. Please try again.' });
    }
});

router.post('/signup', async (req, res) => {
    const { username, password, email, phone } = req.body;
    if (!username || !password || !email || !phone) return res.status(400).json({ error: 'All fields required.' });
    if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    if (!isDBAvailable()) return res.status(503).json({ error: 'Signup requires a database connection. Please try again later.' });
    try {
        const approvedCount = await Admin.countDocuments({ status: 'approved', role: 'admin' });
        if (approvedCount >= MAX_ADMINS) return res.status(403).json({ error: `Maximum of ${MAX_ADMINS} admin accounts reached.` });
        const exists = await Admin.findOne({ username: username.trim() });
        if (exists) return res.status(409).json({ error: 'Username already taken.' });
        const hashed = await bcrypt.hash(password, 10);
        await Admin.create({ username, password: hashed, email, phone, role: 'admin', status: 'pending' });
        res.json({ ok: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ── Admin management (superadmin only) ──
router.get('/admins', requireSuperadmin, async (req, res) => {
    try {
        const admins = await Admin.find({}, '-password').lean();
        res.json(admins);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/approve', requireSuperadmin, async (req, res) => {
    const { target, action } = req.body;
    try {
        const t = await Admin.findOne({ username: target });
        if (!t) return res.status(404).json({ error: 'Admin not found.' });
        if (action === 'approve') {
            const count = await Admin.countDocuments({ status: 'approved', role: 'admin' });
            if (count >= MAX_ADMINS) return res.status(403).json({ error: `Maximum of ${MAX_ADMINS} admins reached.` });
            t.status = 'approved';
            await t.save();
            notifyAdminApproval(t.email, t.phone, t.username, 'approve');
        } else if (action === 'reject') {
            t.status = 'rejected';
            await t.save();
            notifyAdminApproval(t.email, t.phone, t.username, 'reject');
        } else if (action === 'remove') {
            if (t.role === 'superadmin') return res.status(403).json({ error: 'Cannot remove superadmin.' });
            await Admin.deleteOne({ username: target });
        }
        res.json({ ok: true });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── Users (superadmin only) ──
router.get('/users', requireSuperadmin, async (req, res) => {
    if (!isDBAvailable()) return res.json([]);
    try {
        const users = await User.find({}, '-password').sort({ createdAt: -1 }).lean();
        res.json(users);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── Products ──
router.get('/products', requireAdmin, async (req, res) => {
    try {
        if (isDBAvailable()) {
            const dbProducts = await Product.find().lean();
            const dbNames    = new Set(dbProducts.map(p => p.name));
            const extra      = fallback
                .filter(p => !dbNames.has(p.name) && !deletedProductNames.has(p.name))
                .map(applyProductOverrides);
            return res.json([...dbProducts.map(applyProductOverrides), ...extra]);
        }
        res.json(fallback.filter(p => !deletedProductNames.has(p.name)).map(applyProductOverrides));
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/add-product', requireAdmin, async (req, res) => {
    const { name, price, category, images, functions, warranty } = req.body;
    if (!name || !price || !category) return res.status(400).json({ error: 'Name, price and category required.' });
    if (!isDBAvailable()) return res.status(503).json({ error: 'Database not available.' });
    try {
        const exists = await Product.findOne({ name });
        if (exists) return res.status(409).json({ error: `Product "${name}" already exists.` });
        const imgList = Array.isArray(images) ? images.filter(Boolean) : [];
        deletedProductNames.delete(name);
        await Product.create({ name, price: Number(price), category, image: imgList[0] || '', images: imgList, functions: functions || '', warranty: warranty || '', available: true });
        res.json({ ok: true });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

const ALLOWED_EDIT_FIELDS = ['category', 'functions', 'warranty', 'price', 'image', 'images'];

router.post('/edit-product', requireAdmin, async (req, res) => {
    const { name, fields } = req.body;
    if (!name || !fields) return res.status(400).json({ error: 'name and fields required.' });
    // Whitelist fields to prevent mass assignment
    const safeFields = {};
    for (const key of ALLOWED_EDIT_FIELDS) {
        if (fields[key] !== undefined) safeFields[key] = fields[key];
    }
    // Non-superadmin cannot change price via edit-product
    if (req.admin.role !== 'superadmin') delete safeFields.price;
    if (safeFields.images !== undefined) {
        const imgList = Array.isArray(safeFields.images)
            ? safeFields.images.map(img => String(img).trim()).filter(Boolean)
            : [];
        safeFields.images = imgList;
        safeFields.image = imgList[0] || '';
    } else if (safeFields.image !== undefined) {
        const firstImage = String(safeFields.image || '').trim();
        safeFields.image = firstImage;
        safeFields.images = firstImage ? [firstImage] : [];
    }
    try {
        deletedProductNames.delete(name);
        if (isDBAvailable()) {
            const p = await Product.findOne({ name });
            if (p) { Object.assign(p, safeFields); await p.save(); return res.json({ ok: true }); }
        }
        const fb = fallback.find(f => f.name === name);
        if (fb) { Object.assign(fb, safeFields); return res.json({ ok: true }); }
        res.status(404).json({ error: 'Product not found.' });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/delete-product', requireAdmin, async (req, res) => {
    const { name } = req.body;
    try {
        deletedProductNames.add(name);
        if (isDBAvailable()) {
            const del = await Product.findOneAndDelete({ name });
            if (del) return res.json({ ok: true });
        }
        const idx = fallback.findIndex(f => f.name === name);
        if (idx !== -1) { fallback.splice(idx, 1); return res.json({ ok: true }); }
        res.status(404).json({ error: 'Product not found.' });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/availability', requireAdmin, async (req, res) => {
    const { name, available } = req.body;
    if (!name) return res.status(400).json({ error: 'name required.' });
    try {
        availabilityOverrides[name] = available;
        if (isDBAvailable()) await Product.findOneAndUpdate({ name }, { available });
        res.json({ ok: true });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/update-price', requireSuperadmin, async (req, res) => {
    const { name, newPrice } = req.body;
    if (!name || !newPrice || isNaN(newPrice) || Number(newPrice) <= 0)
        return res.status(400).json({ error: 'Valid name and price required.' });
    const np = Number(newPrice);
    try {
        if (isDBAvailable()) {
            const p = await Product.findOne({ name });
            if (p) {
                if (!p.originalPrice) p.originalPrice = p.price;
                p.price = np; await p.save();
                return res.json({ ok: true, originalPrice: p.originalPrice, newPrice: np });
            }
        }
        const fb = fallback.find(f => f.name === name);
        if (!fb) return res.status(404).json({ error: 'Product not found.' });
        const existing = priceOverrides[name];
        priceOverrides[name] = { price: np, originalPrice: existing ? existing.originalPrice : fb.price };
        res.json({ ok: true, originalPrice: priceOverrides[name].originalPrice, newPrice: np });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── Orders ──
router.get('/orders', requireAdmin, async (req, res) => {
    try {
        if (isDBAvailable()) {
            const orders = await Order.find().sort({ createdAt: -1 }).lean();
            return res.json(orders.map(o => ({ ...o, id: o._id })));
        }
        res.json(req.app.locals.orders);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/order-update', requireAdmin, async (req, res) => {
    const { id, status, deliveryDate, adminNote } = req.body;
    if (status === 'cancelled' && req.admin.role !== 'superadmin')
        return res.status(403).json({ error: 'Only superadmin can cancel orders.' });
    try {
        if (isDBAvailable()) {
            const o = await Order.findById(id);
            if (!o) return res.status(404).json({ error: 'Order not found.' });
            const prev = o.status;
            if (status)                    o.status = status;
            if (deliveryDate !== undefined) o.deliveryDate = deliveryDate;
            if (adminNote    !== undefined) o.adminNote = adminNote;
            await o.save();
            if (status === 'delivered' && prev !== 'delivered') await notifyDelivery(o);
            return res.json({ ok: true });
        }
        const o = req.app.locals.orders.find(o => String(o.id) === String(id));
        if (!o) return res.status(404).json({ error: 'Order not found.' });
        const prev = o.status;
        if (status)                    o.status = status;
        if (deliveryDate !== undefined) o.deliveryDate = deliveryDate;
        if (adminNote    !== undefined) o.adminNote = adminNote;
        if (status === 'delivered' && prev !== 'delivered') await notifyDelivery(o);
        res.json({ ok: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.post('/cancel-decline', requireAdmin, async (req, res) => {
    const { orderId } = req.body;
    if (!orderId) return res.status(400).json({ error: 'orderId required.' });
    try {
        if (isDBAvailable()) {
            const o = await Order.findById(orderId);
            if (!o) return res.status(404).json({ error: 'Order not found.' });
            if (o.status !== 'cancelled') return res.status(400).json({ error: 'Order is not cancelled.' });
            o.status = 'pending'; await o.save();
            await notifyCancellation(o, 'declined');
            return res.json({ ok: true });
        }
        const o = req.app.locals.orders.find(o => String(o.id) === String(orderId));
        if (!o) return res.status(404).json({ error: 'Order not found.' });
        if (o.status !== 'cancelled') return res.status(400).json({ error: 'Order is not cancelled.' });
        o.status = 'pending';
        await notifyCancellation(o, 'declined');
        res.json({ ok: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ── Messages ──
router.get('/messages', requireAdmin, async (req, res) => {
    try {
        if (isDBAvailable()) {
            const msgs = await Message.find().sort({ createdAt: -1 }).lean();
            return res.json(msgs.map(m => ({ ...m, id: m._id })));
        }
        res.json(req.app.locals.messages);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/message-reply', requireAdmin, async (req, res) => {
    const { id, reply } = req.body;
    if (!reply) return res.status(400).json({ error: 'Reply text required.' });
    try {
        if (isDBAvailable()) {
            const m = await Message.findByIdAndUpdate(id, { reply }, { new: true });
            if (!m) return res.status(404).json({ error: 'Message not found.' });
            return res.json({ ok: true });
        }
        const m = req.app.locals.messages.find(m => String(m.id) === String(id));
        if (!m) return res.status(404).json({ error: 'Message not found.' });
        m.reply = reply;
        res.json({ ok: true });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/message-delete', requireSuperadmin, async (req, res) => {
    const { id } = req.body;
    try {
        if (isDBAvailable()) {
            await Message.findByIdAndDelete(id);
            return res.json({ ok: true });
        }
        const idx = req.app.locals.messages.findIndex(m => String(m.id) === String(id));
        if (idx === -1) return res.status(404).json({ error: 'Message not found.' });
        req.app.locals.messages.splice(idx, 1);
        res.json({ ok: true });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── Returns ──
router.get('/return-requests', requireAdmin, async (req, res) => {
    try {
        if (isDBAvailable()) {
            const reqs = await ReturnRequest.find().sort({ date: -1 }).lean();
            return res.json(reqs.map(r => ({ ...r, id: r._id })));
        }
        res.json(req.app.locals.returnRequests);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/return-update', requireSuperadmin, async (req, res) => {
    const { id, status } = req.body;
    try {
        if (isDBAvailable()) {
            await ReturnRequest.findByIdAndUpdate(id, { status });
            return res.json({ ok: true });
        }
        const r = req.app.locals.returnRequests.find(r => String(r.id) === String(id));
        if (!r) return res.status(404).json({ error: 'Not found.' });
        r.status = status;
        res.json({ ok: true });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── Password Resets (superadmin only) ──
router.get('/reset-requests', requireSuperadmin, async (req, res) => {
    try {
        if (isDBAvailable()) {
            const reqs = await ResetRequest.find().sort({ date: -1 }).lean();
            return res.json(reqs);
        }
        res.json([]);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/reset-approve', requireSuperadmin, async (req, res) => {
    const { email, newPassword } = req.body;
    if (!email || !newPassword) return res.status(400).json({ error: 'email and newPassword required.' });
    try {
        const hashed = await bcrypt.hash(newPassword, 10);
        if (isDBAvailable()) {
            await User.findOneAndUpdate({ email: email.toLowerCase() }, { password: hashed }).catch(() => {});
            await ResetRequest.findOneAndUpdate({ email: email.toLowerCase(), status: 'pending' }, { status: 'approved', newPassword });
        }
        res.json({ ok: true });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── Activity log (superadmin only) ──
router.get('/login-activity', requireSuperadmin, async (req, res) => {
    try {
        if (isDBAvailable()) {
            const logs = await Activity.find().sort({ time: -1 }).limit(500).lean();
            return res.json(logs);
        }
        res.json([]);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// ── Live counts for badge indicators ──
router.get('/counts', requireAdmin, async (req, res) => {
    try {
        if (isDBAvailable()) {
            const [messages, orders, returns] = await Promise.all([
                Message.countDocuments({ isSystem: false }),
                Order.countDocuments(),
                ReturnRequest.countDocuments({ status: 'pending' })
            ]);
            return res.json({ messages, orders, returns });
        }
        res.json({
            messages: req.app.locals.messages.filter(m => !m.isSystem).length,
            orders:   req.app.locals.orders.length,
            returns:  req.app.locals.returnRequests.filter(r => r.status === 'pending').length
        });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;

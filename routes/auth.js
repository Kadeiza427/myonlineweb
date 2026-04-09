const router       = require('express').Router();
const bcrypt       = require('bcryptjs');
const User         = require('../models/User');
const Activity     = require('../models/Activity');
const ResetRequest = require('../models/ResetRequest');
const { isDBAvailable } = require('../db');

function validatePassword(password) {
    const value = String(password || '');
    if (value.length < 8) return 'Password must be at least 8 characters.';
    if (!/[a-z]/.test(value)) return 'Password must include at least one lowercase letter.';
    if (!/[A-Z]/.test(value)) return 'Password must include at least one uppercase letter.';
    if (!/\d/.test(value)) return 'Password must include at least one number.';
    if (!/[^A-Za-z0-9]/.test(value)) return 'Password must include at least one special character.';
    return '';
}

router.post('/signup', async (req, res) => {
    const { firstName, lastName, name, email, phone, password } = req.body;
    const first = String(firstName || '').trim();
    const last = String(lastName || '').trim();
    const displayName = (first && last) ? `${first} ${last}` : String(name || '').trim();
    if (!displayName || !email || !phone || !password)
        return res.status(400).json({ error: 'All fields required.' });
    const passwordError = validatePassword(password);
    if (passwordError) return res.status(400).json({ error: passwordError });
    if (!isDBAvailable()) return res.json({ ok: true, fallback: true });
    const emailNorm = String(email).trim().toLowerCase();
    const phoneNorm = String(phone).trim();
    try {
        const exists = await User.findOne({ $or: [{ email: emailNorm }, { phone: phoneNorm }] });
        if (exists) {
            const field = exists.email === emailNorm ? 'email' : 'phone number';
            return res.status(409).json({ error: `An account with this ${field} already exists.` });
        }
        const hashed = await bcrypt.hash(password, 10);
        const user   = await User.create({ name: displayName, email: emailNorm, phone: phoneNorm, password: hashed });
        res.json({ ok: true, user: { name: user.name, email: user.email, phone: user.phone } });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.post('/login', async (req, res) => {
    const { input, password } = req.body;
    if (!input || !password) return res.status(400).json({ error: 'Fields required.' });
    if (!isDBAvailable()) return res.json({ ok: true, fallback: true });
    const value = String(input).trim();
    try {
        const user = await User.findOne({ $or: [{ email: value.toLowerCase() }, { phone: value }] });
        if (!user) return res.status(404).json({ error: 'No account found. Please sign in first.' });
        const match = await bcrypt.compare(password, user.password);
        if (!match) return res.status(401).json({ error: 'Incorrect password.' });
        res.json({ ok: true, user: { name: user.name, email: user.email, phone: user.phone } });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.post('/change-password', async (req, res) => {
    const { email, currentPassword, newPassword } = req.body;
    if (!email || !currentPassword || !newPassword)
        return res.status(400).json({ error: 'All fields required.' });
    const passwordError = validatePassword(newPassword);
    if (passwordError) return res.status(400).json({ error: passwordError });
    if (!isDBAvailable()) return res.json({ ok: true, fallback: true });
    try {
        const user = await User.findOne({ email: String(email).trim().toLowerCase() });
        if (!user) return res.status(404).json({ error: 'Account not found.' });
        const match = await bcrypt.compare(currentPassword, user.password);
        if (!match) return res.status(401).json({ error: 'Current password is incorrect.' });
        user.password = await bcrypt.hash(newPassword, 10);
        await user.save();
        res.json({ ok: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.post('/login-activity', async (req, res) => {
    const { name, email, action, detail } = req.body;
    try {
        await Activity.create({ name: name || email, email, action: action || 'login', detail: detail || '' });
    } catch (_) {}
    res.json({ ok: true });
});

router.post('/reset-request', async (req, res) => {
    const { email, name } = req.body;
    if (!email) return res.status(400).json({ error: 'Email required.' });
    if (!isDBAvailable()) return res.status(503).json({ error: 'Database not available.' });
    try {
        const existing = await ResetRequest.findOne({ email: email.toLowerCase(), status: 'pending' });
        if (existing) return res.json({ ok: true, message: 'Request already pending.' });
        await ResetRequest.create({ email, name: name || email });
        res.json({ ok: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;

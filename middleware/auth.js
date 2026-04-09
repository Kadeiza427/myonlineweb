const Admin = require('../models/Admin');
const { isDBAvailable } = require('../db');

async function findAdmin(req, username) {
    if (isDBAvailable()) return Admin.findOne({ username: username.trim() });
    return (req.app.locals.admins || []).find(a => a.username === username.trim()) || null;
}

async function requireAdmin(req, res, next) {
    const username = req.body?.username || req.query?.username;
    if (!username) return res.status(403).json({ error: 'Username required.' });
    try {
        const a = await findAdmin(req, username);
        if (!a || a.status !== 'approved') return res.status(403).json({ error: 'Approved admin only.' });
        req.admin = a;
        next();
    } catch (err) {
        res.status(500).json({ error: 'Auth check failed.' });
    }
}

async function requireSuperadmin(req, res, next) {
    const username = req.body?.username || req.query?.username;
    if (!username) return res.status(403).json({ error: 'Username required.' });
    try {
        const a = await findAdmin(req, username);
        if (!a || a.role !== 'superadmin' || a.status !== 'approved')
            return res.status(403).json({ error: 'Superadmin only.' });
        req.admin = a;
        next();
    } catch (err) {
        res.status(500).json({ error: 'Auth check failed.' });
    }
}

module.exports = { requireAdmin, requireSuperadmin };

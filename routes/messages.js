const router  = require('express').Router();
const Message = require('../models/Message');
const { isDBAvailable } = require('../db');

// User: send message
router.post('/', async (req, res) => {
    const { name, email, text } = req.body;
    if (!email || !text) return res.status(400).json({ error: 'Missing fields.' });
    try {
        if (isDBAvailable()) {
            await Message.create({ name: name || email, email, text });
            return res.json({ ok: true });
        }
        req.app.locals.messages.unshift({ id: Date.now(), name: name || email, email, text, reply: '', createdAt: new Date().toISOString() });
        res.json({ ok: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// User: get own messages (replies + system notifications)
router.get('/my', async (req, res) => {
    const email = (req.query.email || '').toLowerCase().trim();
    if (!email) return res.status(400).json({ error: 'email required.' });
    try {
        if (isDBAvailable()) {
            const msgs = await Message.find({ email }).sort({ createdAt: -1 }).lean();
            return res.json(msgs.map(m => ({ ...m, id: m._id })));
        }
        res.json(req.app.locals.messages.filter(m => (m.email || '').toLowerCase() === email));
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;

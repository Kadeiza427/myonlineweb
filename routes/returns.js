const router        = require('express').Router();
const ReturnRequest = require('../models/ReturnRequest');
const { isDBAvailable } = require('../db');

router.post('/', async (req, res) => {
    const { email, name, product, reason, customReason } = req.body;
    if (!email || !product || !reason) return res.status(400).json({ error: 'Missing fields.' });
    try {
        if (isDBAvailable()) {
            await ReturnRequest.create({ email, name: name || email, product, reason, customReason: customReason || '' });
            return res.json({ ok: true });
        }
        req.app.locals.returnRequests.push({ id: Date.now(), email, name: name || email, product, reason, customReason: customReason || '', date: new Date().toISOString(), status: 'pending' });
        res.json({ ok: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;

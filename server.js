require('dotenv').config();
const express = require('express');
const path    = require('path');
const bcrypt  = require('bcryptjs');
const { connectDB } = require('./db');
const Admin   = require('./models/Admin');

const app = express();
app.use(express.json());
app.use(express.static(__dirname));

// ── CSRF protection: all state-changing API routes must send X-Requested-With header ──
app.use('/api', (req, res, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
    if (req.headers['x-requested-with'] !== 'XMLHttpRequest')
        return res.status(403).json({ error: 'CSRF check failed.' });
    next();
});

// ── In-memory fallback stores (used when MongoDB is unavailable) ──
app.locals.orders         = [];
app.locals.messages       = [];
app.locals.returnRequests = [];
app.locals.admins         = []; // populated in bootstrap when DB is unavailable

// ── Routes ──
const { router: productsRouter } = require('./routes/products');
const ordersRouter   = require('./routes/orders');
const messagesRouter = require('./routes/messages');
const authRouter     = require('./routes/auth');

app.use('/api/products',       productsRouter);
app.use('/api',                authRouter);        // handles /api/login, /api/signup, /api/login-activity, /api/reset-request, /api/change-password
app.use('/api/order',          ordersRouter);      // handles POST /api/order, GET /api/order/my, POST /api/order/cancel
app.use('/api/message',        messagesRouter);    // handles POST /api/message, GET /api/message/my
app.use('/api/return-request', require('./routes/returns'));
app.use('/api/admin',          require('./routes/admin'));

// ── Compatibility aliases for frontend URLs that differ from mounted paths ──
app.post('/api/cancel-order', (req, res, next) => { req.url = '/api/order/cancel'; app._router.handle(req, res, next); });
app.get('/api/my-orders',     (req, res, next) => { req.url = '/api/order/my';    app._router.handle(req, res, next); });
app.get('/api/my-messages',   (req, res, next) => { req.url = '/api/message/my';  app._router.handle(req, res, next); });

// ── HTML pages ──
app.get('/admin', (req, res) => res.sendFile(path.join(__dirname, 'admin.html')));
app.get('/',      (req, res) => res.sendFile(path.join(__dirname, 'index.html')));

// ── Bootstrap default admin accounts then start ──
async function bootstrap() {
    await connectDB();

    const defaultPass = await bcrypt.hash(process.env.ADMIN_DEFAULT_PASS || 'admin1234', 10);
    const defaults = [
        { username: 'superadmin', role: 'superadmin', status: 'approved' },
        { username: 'admin',      role: 'admin',      status: 'approved' }
    ];
    for (const d of defaults) {
        const exists = await Admin.findOne({ username: d.username }).catch(() => null);
        if (!exists) await Admin.create({ ...d, password: defaultPass, email: '', phone: '' }).catch(() => {});
    }

    // If DB is unavailable, seed in-memory admin fallback so login still works
    const { isDBAvailable } = require('./db');
    if (!isDBAvailable()) {
        app.locals.admins = defaults.map(d => ({
            username: d.username, password: defaultPass,
            role: d.role, status: 'approved', email: '', phone: ''
        }));
    }

    const PORT   = process.env.PORT || 3000;
    const server = app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
    server.on('error', err => {
        if (err.code === 'EADDRINUSE') {
            server.close(() => app.listen(PORT + 1, () => console.log(`Server running at http://localhost:${PORT + 1}`)));
        } else {
            console.error('Server error:', err);
            process.exit(1);
        }
    });
}

bootstrap();

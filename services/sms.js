const https = require('https');

function sendSMS(phone, message) {
    if (!phone || !process.env.AT_API_KEY) return;
    const intlPhone = phone.startsWith('+') ? phone : '+254' + phone.replace(/^0/, '');
    const body = new URLSearchParams({
        username: process.env.AT_USERNAME || 'sandbox',
        to: intlPhone,
        message,
        from: 'G69Kenya'
    }).toString();

    const req = https.request({
        hostname: 'api.africastalking.com',
        path: '/version1/messaging',
        method: 'POST',
        headers: {
            'apiKey': process.env.AT_API_KEY,
            'Content-Type': 'application/x-www-form-urlencoded',
            'Accept': 'application/json',
            'Content-Length': Buffer.byteLength(body)
        }
    }, res => {
        let d = '';
        res.on('data', c => d += c);
        res.on('end', () => console.log('SMS sent:', d));
    });
    req.on('error', e => console.warn('SMS failed:', e.message));
    req.write(body);
    req.end();
}

module.exports = { sendSMS };

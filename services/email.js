const nodemailer = require('nodemailer');

const mailer = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_PASS
    }
});

async function sendEmail(to, subject, text) {
    if (!to || !process.env.GMAIL_PASS) return;
    try {
        await mailer.sendMail({ from: `G69 Kenya <${process.env.GMAIL_USER}>`, to, subject, text });
        console.log(`Email sent to ${to}`);
    } catch (e) {
        console.warn('Email failed:', e.message);
    }
}

module.exports = { sendEmail };

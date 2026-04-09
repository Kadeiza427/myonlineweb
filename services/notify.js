const { sendEmail } = require('./email');
const { sendSMS }   = require('./sms');
const Message       = require('../models/Message');
const { isDBAvailable } = require('../db');

async function createSystemMessage(email, text) {
    if (!email || !isDBAvailable()) return;
    await Message.create({ name: 'G69 Kenya', email, text, isSystem: true });
}

async function notifyDelivery(order) {
    const { name = 'Customer', email = '', phone = '' } = order.user || {};
    const items  = (order.items || []).map(i => `${i.name} x${i.qty}`).join(', ');
    const pickup = order.pickup || 'your selected pickup station';
    const total  = `KSh ${Number(order.total).toLocaleString()}`;

    await sendEmail(email,
        '\uD83C\uDFE0 Your Order Has Arrived \u2014 G69 Kenya',
        `Hello ${name},\n\nYour order is ready for pickup.\n\nItems: ${items}\nPickup: ${pickup}\nTotal: ${total}\n\nBring a valid ID.\n\n\u2014 G69 Kenya Team`
    );
    sendSMS(phone, `G69 Kenya: Hi ${name}, your order (${items}) is ready at ${pickup}. Bring your ID. Thank you!`);

    await createSystemMessage(email, `\uD83C\uDFE0 Your order is ready at ${pickup}! Items: ${items}. Total: ${total}. Bring a valid ID.`);
}

async function notifyCancellation(order, outcome) {
    const { name = 'Customer', email = '', phone = '' } = order.user || {};
    const items    = (order.items || []).map(i => `${i.name} x${i.qty}`).join(', ');
    const approved = outcome === 'approved';

    await sendEmail(email,
        approved
            ? `\u2705 Order #${order._id || order.id} Cancellation Confirmed \u2014 G69 Kenya`
            : `\u274C Order #${order._id || order.id} Cancellation Declined \u2014 G69 Kenya`,
        approved
            ? `Hello ${name},\n\nYour cancellation for Order #${order._id || order.id} is APPROVED.\nItems: ${items}\n\nRefund in 3\u20135 business days if applicable.\n\n\u2014 G69 Kenya Team`
            : `Hello ${name},\n\nYour cancellation for Order #${order._id || order.id} was DECLINED.\nItems: ${items}\n\nYour order is still active. Contact us if you need help.\n\n\u2014 G69 Kenya Team`
    );
    sendSMS(phone, approved
        ? `G69 Kenya: Hi ${name}, cancellation for Order #${order._id || order.id} APPROVED. Refund in 3-5 days if applicable.`
        : `G69 Kenya: Hi ${name}, cancellation for Order #${order._id || order.id} DECLINED. Order still active. Contact us.`
    );

    await createSystemMessage(
        email,
        approved
            ? `\u2705 Your cancellation for Order #${order._id || order.id} (${items}) was approved. Refund in 3\u20135 days if applicable.`
            : `\u274C Your cancellation for Order #${order._id || order.id} (${items}) was declined. Your order remains active.`
    );
}

async function notifyAdminApproval(adminEmail, adminPhone, username, action) {
    const approved = action === 'approve';
    await sendEmail(adminEmail,
        approved ? '\u2705 Admin Access Approved \u2014 G69 Kenya' : '\u274C Admin Access Rejected \u2014 G69 Kenya',
        approved
            ? `Hello ${username},\n\nYour admin access has been APPROVED. You can now log in.\n\n\u2014 G69 Kenya System`
            : `Hello ${username},\n\nYour admin access request was REJECTED.\n\n\u2014 G69 Kenya System`
    );
    sendSMS(adminPhone, approved
        ? `G69 Kenya: Hello ${username}, your admin access is APPROVED. You can now log in.`
        : `G69 Kenya: Hello ${username}, your admin access was REJECTED. Contact the administrator.`
    );
}

module.exports = { notifyDelivery, notifyCancellation, notifyAdminApproval };

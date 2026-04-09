// Central API base — points to whichever backend is running
// Node.js backend: http://localhost:3000
// Python backend:  http://localhost:8000
const BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000';

async function request(method, path, body) {
  const opts = {
    method,
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
    },
  };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(`${BASE}${path}`, opts);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || data.detail || 'Request failed');
  return data;
}

export const api = {
  get:    (path)        => request('GET',    path),
  post:   (path, body)  => request('POST',   path, body),
  delete: (path, body)  => request('DELETE', path, body),

  // ── Auth ──
  signup:         (body) => api.post('/api/signup', body),
  login:          (body) => api.post('/api/login', body),
  changePassword: (body) => api.post('/api/change-password', body),
  resetRequest:   (body) => api.post('/api/reset-request', body),
  trackActivity:  (body) => api.post('/api/login-activity', body),

  // ── Products ──
  getProducts: (category) =>
    api.get(`/api/products${category && category !== 'all' ? `?category=${encodeURIComponent(category)}` : ''}`),

  // ── Orders ──
  placeOrder:  (body)            => api.post('/api/order', body),
  myOrders:    (email)           => api.get(`/api/my-orders?email=${encodeURIComponent(email)}`),
  cancelOrder: (orderId, email)  => api.post('/api/cancel-order', { orderId, email }),

  // ── Messages ──
  sendMessage: (body)  => api.post('/api/message', body),
  myMessages:  (email) => api.get(`/api/my-messages?email=${encodeURIComponent(email)}`),

  // ── Returns ──
  submitReturn: (body) => api.post('/api/return-request', body),

  // ── Admin ──
  adminLogin:   (body) => api.post('/api/admin/login', body),
  adminSignup:  (body) => api.post('/api/admin/signup', body),

  adminProducts:    ()       => api.get('/api/admin/products'),
  addProduct:       (body)   => api.post('/api/admin/add-product', body),
  editProduct:      (body)   => api.post('/api/admin/edit-product', body),
  deleteProduct:    (body)   => api.delete('/api/admin/delete-product', body),
  setAvailability:  (body)   => api.post('/api/admin/availability', body),
  updatePrice:      (body)   => api.post('/api/admin/update-price', body),

  adminOrders:      (u)      => api.get(`/api/admin/orders?username=${u}`),
  updateOrder:      (body)   => api.post('/api/admin/order-update', body),
  declineCancel:    (body)   => api.post('/api/admin/cancel-decline', body),

  adminMessages:    (u)      => api.get(`/api/admin/messages?username=${u}`),
  replyMessage:     (body)   => api.post('/api/admin/message-reply', body),
  deleteMessage:    (body)   => api.post('/api/admin/message-delete', body),

  adminReturns:     (u)      => api.get(`/api/admin/return-requests?username=${u}`),
  updateReturn:     (body)   => api.post('/api/admin/return-update', body),

  adminUsers:       (u)      => api.get(`/api/admin/users?username=${u}`),
  adminActivity:    (u)      => api.get(`/api/admin/login-activity?username=${u}`),
  adminCounts:      (u)      => api.get(`/api/admin/counts?username=${u}`),
  adminAdmins:      (u)      => api.get(`/api/admin/admins?username=${u}`),
  adminApprove:     (body)   => api.post('/api/admin/approve', body),
  adminResets:      (u)      => api.get(`/api/admin/reset-requests?username=${u}`),
  adminResetApprove:(body)   => api.post('/api/admin/reset-approve', body),
};

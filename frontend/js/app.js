// js/app.js - User Portal Application
let currentUser = null;
let fuels = [];

// ---- Init ----
document.addEventListener('DOMContentLoaded', async () => {
    const token = localStorage.getItem('fn_token');
    if (token) {
        try {
            currentUser = await api.get('/auth/me');
            if (currentUser.role === 'admin') {
                window.location.href = 'pages/admin.html';
                return;
            }
            showApp();
        } catch { localStorage.removeItem('fn_token'); showAuth(); }
    } else {
        showAuth();
    }
});

function showAuth() { document.getElementById('auth-section').classList.remove('hidden'); document.getElementById('app-section').classList.add('hidden'); }
function showApp()  { document.getElementById('auth-section').classList.add('hidden'); document.getElementById('app-section').classList.remove('hidden'); updateNavUser(); loadFuels(); showPage('home'); }

function updateNavUser() {
    document.getElementById('nav-user-name').textContent = currentUser?.name || '';
    document.getElementById('nav-auth-btns').classList.add('hidden');
    document.getElementById('nav-user-info').classList.remove('hidden');
}

// ---- Auth Tabs ----
document.querySelectorAll('.auth-tab').forEach(tab => {
    tab.addEventListener('click', () => {
        document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        document.getElementById('login-form').classList.toggle('hidden', tab.dataset.tab !== 'login');
        document.getElementById('register-form').classList.toggle('hidden', tab.dataset.tab !== 'register');
    });
});

// ---- Login ----
document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type=submit]');
    btn.disabled = true; btn.textContent = 'Signing in...';
    try {
        const data = await api.post('/auth/login', {
            email:    document.getElementById('login-email').value,
            password: document.getElementById('login-password').value
        });
        localStorage.setItem('fn_token', data.token);
        currentUser = data.user;
        if (currentUser.role === 'admin') { window.location.href = 'pages/admin.html'; return; }
        toast('Welcome back, ' + currentUser.name + '!', 'success');
        showApp();
    } catch (err) {
        toast(err.message, 'error');
    } finally {
        btn.disabled = false; btn.textContent = 'Sign In';
    }
});

// ---- Register ----
document.getElementById('register-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type=submit]');
    btn.disabled = true; btn.textContent = 'Creating account...';
    try {
        const data = await api.post('/auth/register', {
            name:     document.getElementById('reg-name').value,
            email:    document.getElementById('reg-email').value,
            phone:    document.getElementById('reg-phone').value,
            password: document.getElementById('reg-password').value,
            address:  document.getElementById('reg-address').value
        });
        localStorage.setItem('fn_token', data.token);
        currentUser = data.user;
        toast('Account created! Welcome to Fuel Now!', 'success');
        showApp();
    } catch (err) {
        toast(err.message, 'error');
    } finally {
        btn.disabled = false; btn.textContent = 'Create Account';
    }
});

// ---- Logout ----
function logout() {
    localStorage.removeItem('fn_token');
    currentUser = null;
    showAuth();
    toast('Logged out successfully', 'info');
}

// ---- Navigation ----
function showPage(page) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.nav-link[data-page]').forEach(l => l.classList.remove('active'));
    const el = document.getElementById(`page-${page}`);
    if (el) el.classList.add('active');
    document.querySelector(`.nav-link[data-page="${page}"]`)?.classList.add('active');

    if (page === 'orders')   loadOrders();
    if (page === 'track')    loadTracking();
    if (page === 'payments') loadPayments();
    if (page === 'feedback') loadFeedback();
    if (page === 'order')    loadFuels();
}

document.querySelectorAll('.nav-link[data-page]').forEach(link => {
    link.addEventListener('click', () => {
        if (!currentUser) { toast('Please login first', 'warning'); return; }
        showPage(link.dataset.page);
    });
});

// ---- Load Fuels ----
async function loadFuels() {
    try {
        fuels = await api.get('/fuels');
        renderFuelCards();
    } catch (err) { toast(err.message, 'error'); }
}

function renderFuelCards() {
    const icons = { Petrol: '⛽', Diesel: '🛢️', CNG: '💨' };
    const container = document.getElementById('fuel-cards');
    if (!container) return;
    container.innerHTML = fuels.map(f => `
        <div class="fuel-card" onclick="selectFuel(${f.fuel_id})" id="fuel-${f.fuel_id}">
            <div class="fuel-icon">${icons[f.fuel_name] || '⛽'}</div>
            <h3>${f.fuel_name}</h3>
            <div class="price">${fmt.currency(f.price_per_litre)}/L</div>
            <div class="stock">Stock: ${parseFloat(f.stock || 0).toFixed(0)}L</div>
        </div>`).join('');
}

let selectedFuelId = null;
function selectFuel(id) {
    selectedFuelId = id;
    document.querySelectorAll('.fuel-card').forEach(c => c.classList.remove('selected'));
    document.getElementById(`fuel-${id}`)?.classList.add('selected');
    updateOrderTotal();
}

function updateOrderTotal() {
    const qty = parseFloat(document.getElementById('order-qty')?.value || 0);
    const fuel = fuels.find(f => f.fuel_id === selectedFuelId);
    if (fuel && qty > 0) {
        document.getElementById('order-total').textContent = fmt.currency(fuel.price_per_litre * qty);
    }
}

// ---- Place Order ----
document.getElementById('order-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!selectedFuelId) { toast('Please select a fuel type', 'warning'); return; }
    const btn = e.target.querySelector('button[type=submit]');
    btn.disabled = true; btn.textContent = 'Placing order...';
    try {
        const order = await api.post('/orders', {
            fuel_id:          selectedFuelId,
            quantity_litres:  parseFloat(document.getElementById('order-qty').value),
            delivery_address: document.getElementById('order-address').value,
            delivery_date:    document.getElementById('order-date').value,
            delivery_time:    document.getElementById('order-time').value,
            payment_mode:     document.getElementById('order-payment').value,
        });
        toast('Order placed successfully! Order #' + order.order_id, 'success');

        // If online payment, process it
        if (document.getElementById('order-payment').value === 'online') {
            await api.post(`/payments/${order.order_id}/process`, {
                payment_mode: 'online',
                transaction_id: 'TXN' + Date.now(),
                payment_details: { method: 'card', status: 'success' }
            });
            toast('Payment processed successfully!', 'success');
        }
        e.target.reset(); selectedFuelId = null;
        document.querySelectorAll('.fuel-card').forEach(c => c.classList.remove('selected'));
        showPage('orders');
    } catch (err) {
        toast(err.message, 'error');
    } finally {
        btn.disabled = false; btn.textContent = '🛒 Place Order';
    }
});

// ---- Load Orders ----
async function loadOrders() {
    const tbody = document.getElementById('orders-tbody');
    if (!tbody) return;
    tbody.innerHTML = '<tr><td colspan="8" class="text-center"><div class="spinner"></div></td></tr>';
    try {
        const orders = await api.get('/orders');
        if (!orders.length) { tbody.innerHTML = '<tr><td colspan="8" class="text-center text-muted">No orders yet</td></tr>'; return; }
        tbody.innerHTML = orders.map(o => `
            <tr>
                <td>#${o.order_id}</td>
                <td>${o.fuel_name}</td>
                <td>${o.quantity_litres}L</td>
                <td>${fmt.currency(o.total_amount)}</td>
                <td>${fmt.date(o.delivery_date)}</td>
                <td>${badge(o.status)}</td>
                <td>${badge(o.payment_status)}</td>
                <td>
                    <button class="btn btn-sm btn-outline" onclick="viewOrderTracking(${o.order_id})">Track</button>
                    ${o.status === 'pending' ? `<button class="btn btn-sm btn-danger" onclick="cancelOrder(${o.order_id})">Cancel</button>` : ''}
                    ${o.status === 'delivered' ? `<button class="btn btn-sm btn-success" onclick="openFeedback(${o.order_id})">Review</button>` : ''}
                </td>
            </tr>`).join('');
    } catch (err) { toast(err.message, 'error'); }
}

async function cancelOrder(id) {
    if (!confirm('Cancel this order?')) return;
    try {
        await api.delete(`/orders/${id}`);
        toast('Order cancelled', 'success');
        loadOrders();
    } catch (err) { toast(err.message, 'error'); }
}

// ---- Order Tracking ----
async function loadTracking() {
    const container = document.getElementById('tracking-container');
    if (!container) return;
    try {
        const orders = await api.get('/orders');
        const active = orders.filter(o => !['delivered','cancelled'].includes(o.status));
        if (!active.length) { container.innerHTML = '<div class="empty-state"><div class="icon">📦</div><p>No active orders to track</p></div>'; return; }
        container.innerHTML = active.map(o => renderTrackingCard(o)).join('');
    } catch (err) { toast(err.message, 'error'); }
}

async function viewOrderTracking(id) {
    showPage('track');
    try {
        const o = await api.get(`/orders/${id}`);
        document.getElementById('tracking-container').innerHTML = renderTrackingCard(o);
    } catch (err) { toast(err.message, 'error'); }
}

function renderTrackingCard(o) {
    const steps = ['pending','confirmed','assigned','in_transit','delivered'];
    const currentIdx = steps.indexOf(o.status);
    return `
    <div class="card mt-2">
        <div class="card-header">
            <h3>Order #${o.order_id} - ${o.fuel_name}</h3>
            ${badge(o.status)}
        </div>
        <div class="tracking-steps">
            ${steps.map((s, i) => `
            <div class="step ${i < currentIdx ? 'done' : i === currentIdx ? 'active' : ''}">
                <div class="step-dot">${i < currentIdx ? '✓' : i === currentIdx ? '●' : '○'}</div>
                <div class="step-label">${s.replace('_',' ').toUpperCase()}</div>
            </div>`).join('')}
        </div>
        <div class="form-row mt-2">
            <div><strong>Quantity:</strong> ${o.quantity_litres}L</div>
            <div><strong>Amount:</strong> ${fmt.currency(o.total_amount)}</div>
            <div><strong>Delivery Date:</strong> ${fmt.date(o.delivery_date)}</div>
            <div><strong>Driver:</strong> ${o.driver_name || 'Not assigned yet'}</div>
        </div>
        ${o.current_location && o.current_location.address ? `<p class="mt-1 text-sm text-muted">📍 Driver at: ${o.current_location.address}</p>` : ''}
    </div>`;
}

// ---- Payments ----
async function loadPayments() {
    const tbody = document.getElementById('payments-tbody');
    if (!tbody) return;
    tbody.innerHTML = '<tr><td colspan="6" class="text-center"><div class="spinner"></div></td></tr>';
    try {
        const payments = await api.get('/payments');
        if (!payments.length) { tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">No payments yet</td></tr>'; return; }
        tbody.innerHTML = payments.map(p => `
            <tr>
                <td>#${p.payment_id}</td>
                <td>#${p.order_id}</td>
                <td>${fmt.currency(p.amount)}</td>
                <td>${badge(p.payment_mode)}</td>
                <td>${badge(p.payment_status)}</td>
                <td>${fmt.datetime(p.paid_at)}</td>
            </tr>`).join('');
    } catch (err) { toast(err.message, 'error'); }
}

// ---- Feedback ----
async function loadFeedback() {
    const list = document.getElementById('feedback-list');
    if (!list) return;
    list.innerHTML = '<div class="spinner"></div>';
    try {
        const feedbacks = await api.get('/feedback');
        if (!feedbacks.length) { 
            list.innerHTML = '<div class="empty-state"><div class="icon">💬</div><p>No feedback yet. Be the first to share your experience!</p></div>'; 
            return; 
        }
        list.innerHTML = feedbacks.map(f => `
            <div class="card mt-1">
                <div class="flex" style="justify-content:space-between;align-items:flex-start">
                    <div>
                        <strong style="color:var(--primary)">${f.fuel_name || (f.order_id ? 'Order #'+f.order_id : 'General Feedback')}</strong>
                        <div class="text-sm text-muted mt-0.5">${fmt.date(f.created_at)} · ${f.category}</div>
                    </div>
                    <span style="font-size:1.1rem">${'⭐'.repeat(f.rating)}</span>
                </div>
                <p class="mt-1" style="line-height:1.5">${f.comment || '<em>No comment provided</em>'}</p>
            </div>`).join('');
    } catch (err) { toast(err.message, 'error'); }
}


let feedbackOrderId = null;
function openFeedback(orderId) {
    feedbackOrderId = orderId;
    document.getElementById('feedback-modal').classList.remove('hidden');
}

document.getElementById('feedback-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
        await api.post('/feedback', {
            order_id: feedbackOrderId,
            rating:   parseInt(document.getElementById('fb-rating').value),
            comment:  document.getElementById('fb-comment').value,
            category: document.getElementById('fb-category').value
        });
        toast('Thank you for your feedback!', 'success');
        document.getElementById('feedback-modal').classList.add('hidden');
        e.target.reset();
        loadFeedback();
    } catch (err) { toast(err.message, 'error'); }
});


// Set min date for delivery to tomorrow
document.addEventListener('DOMContentLoaded', () => {
    const dateInput = document.getElementById('order-date');
    if (dateInput) {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        dateInput.min = tomorrow.toISOString().split('T')[0];
    }
});

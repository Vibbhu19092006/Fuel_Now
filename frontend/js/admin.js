// js/admin.js - Admin Dashboard Application
let adminUser = null;

document.addEventListener('DOMContentLoaded', async () => {
    const token = localStorage.getItem('fn_token');
    if (!token) { window.location.href = '../index.html'; return; }
    try {
        adminUser = await api.get('/auth/me');
        if (adminUser.role !== 'admin') { window.location.href = '../index.html'; return; }
        document.getElementById('admin-name').textContent = adminUser.name;
        loadSection('dashboard');
    } catch { window.location.href = '../index.html'; }
});

function adminLogout() {
    localStorage.removeItem('fn_token');
    window.location.href = '../index.html';
}

// ---- Sidebar Navigation ----
function loadSection(section) {
    document.querySelectorAll('.sidebar-item').forEach(i => i.classList.remove('active'));
    document.querySelectorAll('.admin-section').forEach(s => s.classList.add('hidden'));
    document.querySelector(`.sidebar-item[data-section="${section}"]`)?.classList.add('active');
    document.getElementById(`section-${section}`)?.classList.remove('hidden');

    const loaders = {
        dashboard: loadDashboard,
        users:     loadUsers,
        orders:    loadAdminOrders,
        delivery:  loadDeliveries,
        inventory: loadInventory,
        payments:  loadAdminPayments,
        feedback:  loadAdminFeedback,
        reports:   loadReports,
    };
    loaders[section]?.();
}

// ---- Dashboard ----
async function loadDashboard() {
    try {
        const stats = await api.get('/admin/reports/summary');
        document.getElementById('stat-orders').textContent   = stats.total_orders || 0;
        document.getElementById('stat-revenue').textContent  = fmt.currency(stats.total_revenue);
        document.getElementById('stat-users').textContent    = stats.total_users || 0;
        document.getElementById('stat-pending').textContent  = stats.pending || 0;

        // Fuel breakdown table
        const fuels = stats.fuel_breakdown || [];
        document.getElementById('fuel-breakdown').innerHTML = fuels.map(f => `
            <tr>
                <td>${f.fuel_name}</td>
                <td>${f.orders || 0}</td>
                <td>${parseFloat(f.litres_sold || 0).toFixed(0)}L</td>
                <td>${fmt.currency(f.revenue)}</td>
                <td>${badge(f.rank === 1 ? 'completed' : 'pending')} #${f.rank}</td>
            </tr>`).join('') || '<tr><td colspan="5" class="text-center text-muted">No data</td></tr>';
    } catch (err) { toast(err.message, 'error'); }
}

// ---- Users ----
async function loadUsers() {
    const tbody = document.getElementById('users-tbody');
    tbody.innerHTML = '<tr><td colspan="7" class="text-center"><div class="spinner"></div></td></tr>';
    try {
        const users = await api.get('/admin/users');
        tbody.innerHTML = users.map(u => `
            <tr>
                <td>#${u.user_id}</td>
                <td>${u.name}</td>
                <td>${u.email}</td>
                <td>${u.phone}</td>
                <td>${badge(u.role)}</td>
                <td>${u.total_orders} / ${fmt.currency(u.total_spent)}</td>
                <td>
                    <button class="btn btn-sm ${u.is_active ? 'btn-danger' : 'btn-success'}"
                        onclick="toggleUser(${u.user_id}, this)">
                        ${u.is_active ? 'Deactivate' : 'Activate'}
                    </button>
                </td>
            </tr>`).join('');
    } catch (err) { toast(err.message, 'error'); }
}

async function toggleUser(id, btn) {
    try {
        const res = await api.patch(`/admin/users/${id}/toggle`);
        toast(`User ${res.is_active ? 'activated' : 'deactivated'}`, 'success');
        loadUsers();
    } catch (err) { toast(err.message, 'error'); }
}

// ---- Admin Orders ----
async function loadAdminOrders() {
    const tbody = document.getElementById('admin-orders-tbody');
    tbody.innerHTML = '<tr><td colspan="8" class="text-center"><div class="spinner"></div></td></tr>';
    try {
        const orders = await api.get('/orders');
        tbody.innerHTML = orders.map(o => `
            <tr>
                <td>#${o.order_id}</td>
                <td>${o.customer_name}</td>
                <td>${o.fuel_name} - ${o.quantity_litres}L</td>
                <td>${fmt.currency(o.total_amount)}</td>
                <td>${fmt.date(o.delivery_date)}</td>
                <td>${badge(o.status)}</td>
                <td>${badge(o.payment_status)}</td>
                <td>
                    <select class="form-control" style="width:130px;padding:.3rem" onchange="updateOrderStatus(${o.order_id}, this.value)">
                        <option value="">Update Status</option>
                        ${['confirmed','assigned','in_transit','delivered','cancelled'].map(s =>
                            `<option value="${s}" ${o.status===s?'selected':''}>${s}</option>`
                        ).join('')}
                    </select>
                </td>
            </tr>`).join('');
    } catch (err) { toast(err.message, 'error'); }
}

async function updateOrderStatus(id, status) {
    if (!status) return;
    try {
        await api.patch(`/orders/${id}/status`, { status });
        toast('Order status updated', 'success');
        loadAdminOrders();
    } catch (err) { toast(err.message, 'error'); }
}

// ---- Deliveries ----
async function loadDeliveries() {
    const tbody = document.getElementById('delivery-tbody');
    tbody.innerHTML = '<tr><td colspan="7" class="text-center"><div class="spinner"></div></td></tr>';
    try {
        const [deliveries, drivers] = await Promise.all([
            api.get('/delivery'),
            api.get('/admin/drivers')
        ]);

        // Populate driver select options
        const driverOptions = drivers.map(d => `<option value="${d.user_id}">${d.name}</option>`).join('');

        tbody.innerHTML = deliveries.map(d => `
            <tr>
                <td>#${d.delivery_id}</td>
                <td>#${d.order_id}</td>
                <td>${d.customer_name}</td>
                <td>${d.fuel_name} - ${d.quantity_litres}L</td>
                <td>${d.driver_name || '<em>Unassigned</em>'}</td>
                <td>${badge(d.status)}</td>
                <td>
                    ${d.status === 'pending' ? `
                    <select class="form-control" style="width:140px;padding:.3rem" onchange="assignDriver(${d.delivery_id}, this.value)">
                        <option value="">Assign Driver</option>
                        ${driverOptions}
                    </select>` : `<span class="text-sm text-muted">${fmt.datetime(d.delivered_at) || '-'}</span>`}
                </td>
            </tr>`).join('');
    } catch (err) { toast(err.message, 'error'); }
}

async function assignDriver(deliveryId, driverId) {
    if (!driverId) return;
    try {
        await api.patch(`/delivery/${deliveryId}/assign`, { driver_id: parseInt(driverId) });
        toast('Driver assigned successfully', 'success');
        loadDeliveries();
    } catch (err) { toast(err.message, 'error'); }
}

// ---- Inventory ----
async function loadInventory() {
    const container = document.getElementById('inventory-cards');
    container.innerHTML = '<div class="spinner"></div>';
    try {
        const items = await api.get('/admin/inventory');
        container.innerHTML = items.map(i => `
            <div class="card">
                <div class="card-header">
                    <h3>⛽ ${i.fuel_name}</h3>
                    <span class="fw-bold" style="color:var(--primary)">${fmt.currency(i.price_per_litre)}/L</span>
                </div>
                <div style="margin-bottom:1rem">
                    <div style="background:var(--gray-lt);border-radius:20px;height:12px;overflow:hidden">
                        <div style="background:var(--primary);height:100%;width:${Math.min(100, (i.quantity_litres/10000)*100)}%;border-radius:20px;transition:.5s"></div>
                    </div>
                    <p class="text-sm text-muted mt-1">${parseFloat(i.quantity_litres).toFixed(0)}L available</p>
                </div>
                <div class="flex gap-1">
                    <input type="number" id="inv-qty-${i.fuel_id}" class="form-control" value="${parseFloat(i.quantity_litres).toFixed(0)}" min="0">
                    <button class="btn btn-primary" onclick="updateInventory(${i.fuel_id})">Update</button>
                </div>
                <p class="text-sm text-muted mt-1">Service Areas: ${(i.service_areas || []).join(', ')}</p>
            </div>`).join('');
    } catch (err) { toast(err.message, 'error'); }
}

async function updateInventory(fuelId) {
    const qty = document.getElementById(`inv-qty-${fuelId}`).value;
    try {
        await api.patch(`/admin/inventory/${fuelId}`, { quantity_litres: parseFloat(qty) });
        toast('Inventory updated', 'success');
        loadInventory();
    } catch (err) { toast(err.message, 'error'); }
}

// ---- Admin Payments ----
async function loadAdminPayments() {
    const tbody = document.getElementById('admin-payments-tbody');
    tbody.innerHTML = '<tr><td colspan="7" class="text-center"><div class="spinner"></div></td></tr>';
    try {
        const payments = await api.get('/payments');
        tbody.innerHTML = payments.map(p => `
            <tr>
                <td>#${p.payment_id}</td>
                <td>${p.customer_name}</td>
                <td>#${p.order_id}</td>
                <td>${fmt.currency(p.amount)}</td>
                <td>${badge(p.payment_mode)}</td>
                <td>${badge(p.payment_status)}</td>
                <td>${fmt.datetime(p.paid_at)}</td>
            </tr>`).join('');
    } catch (err) { toast(err.message, 'error'); }
}

// ---- Admin Feedback ----
async function loadAdminFeedback() {
    const tbody = document.getElementById('admin-feedback-tbody');
    tbody.innerHTML = '<tr><td colspan="5" class="text-center"><div class="spinner"></div></td></tr>';
    try {
        const feedbacks = await api.get('/feedback');
        tbody.innerHTML = feedbacks.map(f => `
            <tr>
                <td>${f.customer_name}</td>
                <td>#${f.order_id || '-'}</td>
                <td>${'⭐'.repeat(f.rating)}</td>
                <td>${f.category}</td>
                <td>${f.comment || '-'}</td>
            </tr>`).join('');
    } catch (err) { toast(err.message, 'error'); }
}

// ---- Reports ----
async function loadReports() {
    try {
        const stats = await api.get('/admin/reports/summary');
        document.getElementById('report-summary').innerHTML = `
            <div class="stats-grid">
                <div class="stat-card"><div class="stat-icon">📦</div><div class="stat-info"><h4>${stats.total_orders}</h4><p>Total Orders</p></div></div>
                <div class="stat-card"><div class="stat-icon">✅</div><div class="stat-info"><h4>${stats.delivered}</h4><p>Delivered</p></div></div>
                <div class="stat-card"><div class="stat-icon">❌</div><div class="stat-info"><h4>${stats.cancelled}</h4><p>Cancelled</p></div></div>
                <div class="stat-card"><div class="stat-icon">💰</div><div class="stat-info"><h4>${fmt.currency(stats.total_revenue)}</h4><p>Total Revenue</p></div></div>
                <div class="stat-card"><div class="stat-icon">👥</div><div class="stat-info"><h4>${stats.total_users}</h4><p>Total Users</p></div></div>
                <div class="stat-card"><div class="stat-icon">🚗</div><div class="stat-info"><h4>${stats.drivers}</h4><p>Drivers</p></div></div>
            </div>`;
    } catch (err) { toast(err.message, 'error'); }
}

async function filterOrderReport() {
    const from   = document.getElementById('report-from').value;
    const to     = document.getElementById('report-to').value;
    const status = document.getElementById('report-status').value;
    const tbody  = document.getElementById('report-orders-tbody');
    tbody.innerHTML = '<tr><td colspan="7" class="text-center"><div class="spinner"></div></td></tr>';
    try {
        const params = new URLSearchParams();
        if (from)   params.append('from', from);
        if (to)     params.append('to', to);
        if (status) params.append('status', status);
        const orders = await api.get(`/admin/reports/orders?${params}`);
        tbody.innerHTML = orders.map(o => `
            <tr>
                <td>#${o.order_id}</td>
                <td>${o.name}</td>
                <td>${o.fuel_name}</td>
                <td>${o.quantity_litres}L</td>
                <td>${fmt.currency(o.total_amount)}</td>
                <td>${badge(o.status)}</td>
                <td>${badge(o.payment_status)}</td>
            </tr>`).join('') || '<tr><td colspan="7" class="text-center text-muted">No records found</td></tr>';
    } catch (err) { toast(err.message, 'error'); }
}

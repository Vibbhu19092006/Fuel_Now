// js/api.js - Centralized API utility
const API_BASE = window.location.origin.includes('localhost') 
    ? 'http://localhost:5000/api' 
    : '/api';

const api = {
    token: () => localStorage.getItem('fn_token'),

    headers() {
        const h = { 'Content-Type': 'application/json' };
        if (this.token()) h['Authorization'] = `Bearer ${this.token()}`;
        return h;
    },

    async request(method, path, body) {
        const res = await fetch(`${API_BASE}${path}`, {
            method,
            headers: this.headers(),
            body: body ? JSON.stringify(body) : undefined
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Request failed');
        return data;
    },

    get:    (path)       => api.request('GET',    path),
    post:   (path, body) => api.request('POST',   path, body),
    patch:  (path, body) => api.request('PATCH',  path, body),
    delete: (path)       => api.request('DELETE', path),
};

// Toast notification
function toast(msg, type = 'info') {
    const container = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
    el.innerHTML = `<span>${icons[type] || 'ℹ️'}</span><span>${msg}</span>`;
    container.appendChild(el);
    setTimeout(() => el.remove(), 4000);
}

// Format currency
const fmt = {
    currency: (n) => `₹${parseFloat(n || 0).toFixed(2)}`,
    date:     (d) => d ? new Date(d).toLocaleDateString('en-IN') : '-',
    datetime: (d) => d ? new Date(d).toLocaleString('en-IN') : '-',
};

// Badge HTML
function badge(status) {
    return `<span class="badge badge-${status?.toLowerCase()}">${status || '-'}</span>`;
}

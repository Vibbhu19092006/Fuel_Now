// controllers/adminController.js
const db = require('../db');

exports.getUsers = async (req, res) => {
    try {
        const result = await db.query(`
            SELECT u.user_id, u.name, u.email, u.phone, u.role, u.is_active,
            COUNT(o.order_id) as total_orders,
            COALESCE(SUM(o.total_amount), 0) as total_spent
            FROM users u
            LEFT JOIN orders o ON u.user_id = o.user_id
            GROUP BY u.user_id
            ORDER BY u.created_at DESC
        `);
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error fetching users' });
    }
};

exports.toggleUser = async (req, res) => {
    try {
        const result = await db.query(
            'UPDATE users SET is_active = NOT is_active WHERE user_id = $1 RETURNING *',
            [req.params.id]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'User not found' });
        res.json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error toggling user' });
    }
};

exports.getInventory = async (req, res) => {
    try {
        const result = await db.query('SELECT * FROM fuel_type ORDER BY fuel_id');
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error fetching inventory' });
    }
};

exports.updateInventory = async (req, res) => {
    try {
        const { quantity_litres } = req.body;
        const result = await db.query(
            'UPDATE fuel_type SET available_stock = $1 WHERE fuel_id = $2 RETURNING *',
            [quantity_litres, req.params.fuelId]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Fuel not found' });
        res.json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error updating inventory' });
    }
};

exports.getSummaryReport = async (req, res) => {
    try {
        const statsRes = await db.query(`
            SELECT 
                COUNT(*) as total_orders,
                COUNT(*) FILTER (WHERE status = 'delivered') as delivered,
                COUNT(*) FILTER (WHERE status = 'cancelled') as cancelled,
                COUNT(*) FILTER (WHERE status = 'pending') as pending,
                COALESCE(SUM(total_amount), 0) as total_revenue
            FROM orders
        `);
        
        const userCountRes = await db.query('SELECT COUNT(*) as total_users FROM users');
        const driverCountRes = await db.query("SELECT COUNT(*) as drivers FROM users WHERE role = 'delivery'");
        
        const fuelBreakdownRes = await db.query(`
            SELECT f.fuel_name, COUNT(o.order_id) as orders, COALESCE(SUM(o.total_amount), 0) as revenue
            FROM fuel_type f
            LEFT JOIN orders o ON f.fuel_id = o.fuel_id
            GROUP BY f.fuel_id, f.fuel_name
        `);

        res.json({
            ...statsRes.rows[0],
            total_users: userCountRes.rows[0].total_users,
            drivers: driverCountRes.rows[0].drivers,
            fuel_breakdown: fuelBreakdownRes.rows
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error generating report' });
    }
};

exports.getOrderReport = async (req, res) => {
    try {
        const result = await db.query(`
            SELECT o.*, u.name as customer_name, f.fuel_name
            FROM orders o
            JOIN users u ON o.user_id = u.user_id
            JOIN fuel_type f ON o.fuel_id = f.fuel_id
            ORDER BY o.created_at DESC
        `);
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error fetching order report' });
    }
};

exports.getDrivers = async (req, res) => {
    try {
        const result = await db.query("SELECT user_id, name, email, phone FROM users WHERE role = 'delivery' AND is_active = true");
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error fetching drivers' });
    }
};


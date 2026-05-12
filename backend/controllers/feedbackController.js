// controllers/feedbackController.js
const pool = require('../db');

// GET /api/feedback
exports.getFeedback = async (req, res) => {
    try {
        const isAdmin = req.user.role === 'admin';
        const { rows } = await pool.query(`
            SELECT f.*, u.name AS customer_name, ft.fuel_name
            FROM feedback f
            JOIN users u ON f.user_id = u.user_id
            LEFT JOIN orders o ON f.order_id = o.order_id
            LEFT JOIN fuel_type ft ON o.fuel_id = ft.fuel_id
            ${isAdmin ? '' : 'WHERE f.user_id = $1'}
            ORDER BY f.created_at DESC`,
            isAdmin ? [] : [req.user.user_id]
        );
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// POST /api/feedback
exports.createFeedback = async (req, res) => {
    const { order_id, rating, comment, category } = req.body;
    try {
        const { rows } = await pool.query(
            `INSERT INTO feedback (user_id,order_id,rating,comment,category)
             VALUES ($1,$2,$3,$4,$5) RETURNING *`,
            [req.user.user_id, order_id, rating, comment, category || 'general']
        );
        res.status(201).json(rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

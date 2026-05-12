// controllers/paymentController.js
const db = require('../db');

exports.getPayments = async (req, res) => {
    try {
        const result = await db.query(`
            SELECT p.*, u.name as customer_name, o.total_amount
            FROM payment p
            JOIN orders o ON p.order_id = o.order_id
            JOIN users u ON o.user_id = u.user_id
            ORDER BY p.paid_at DESC
        `);
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error fetching payments' });
    }
};

exports.processPayment = async (req, res) => {
    try {
        const { payment_mode, transaction_id } = req.body;
        const result = await db.query(
            `UPDATE payment SET payment_status = $1, payment_mode = $2, transaction_id = $3, paid_at = NOW() 
             WHERE order_id = $4 RETURNING *`,
            ['completed', payment_mode, transaction_id, req.params.orderId]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Payment record not found' });
        res.json({ message: 'Payment successful', payment: result.rows[0] });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error processing payment' });
    }
};


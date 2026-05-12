// controllers/deliveryController.js
const db = require('../db');

// GET /api/delivery
exports.getDeliveries = async (req, res) => {
    try {
        let query = `
            SELECT d.*, o.delivery_address, o.delivery_date, o.delivery_time, o.total_amount,
            u.name as customer_name, drv.name as driver_name, f.fuel_name
            FROM delivery d
            JOIN orders o ON d.order_id = o.order_id
            JOIN users u ON o.user_id = u.user_id
            JOIN fuel_type f ON o.fuel_id = f.fuel_id
            LEFT JOIN users drv ON d.driver_id = drv.user_id
        `;
        let params = [];

        if (req.user.role === 'delivery') {
            query += ' WHERE d.driver_id = $1';
            params.push(req.user.user_id);
        } else if (req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Unauthorized' });
        }

        query += ' ORDER BY d.assigned_at DESC NULLS LAST';
        const result = await db.query(query, params);
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error fetching deliveries' });
    }
};

// PATCH /api/delivery/:id/assign
exports.assignDriver = async (req, res) => {
    const client = await db.connect();
    try {
        const { driver_id } = req.body;
        await client.query('BEGIN');

        const deliveryRes = await client.query(
            'UPDATE delivery SET driver_id = $1, status = $2, assigned_at = NOW() WHERE delivery_id = $3 RETURNING *',
            [driver_id, 'assigned', req.params.id]
        );
        const delivery = deliveryRes.rows[0];
        if (!delivery) throw new Error('Delivery not found');

        await client.query(
            'UPDATE orders SET status = $1 WHERE order_id = $2',
            ['assigned', delivery.order_id]
        );

        await client.query('COMMIT');
        res.json(delivery);
    } catch (err) {
        await client.query('ROLLBACK');
        console.error(err);
        res.status(500).json({ error: err.message || 'Server error assigning driver' });
    } finally {
        client.release();
    }
};

// PATCH /api/delivery/:id/status
exports.updateDeliveryStatus = async (req, res) => {
    const client = await db.connect();
    try {
        const { status } = req.body;
        await client.query('BEGIN');

        const updateFields = ['status = $1'];
        const params = [status, req.params.id];

        if (status === 'delivered') {
            updateFields.push('delivered_at = NOW()');
        }

        const deliveryRes = await client.query(
            `UPDATE delivery SET ${updateFields.join(', ')} WHERE delivery_id = $${params.length} RETURNING *`,
            params
        );
        const delivery = deliveryRes.rows[0];
        if (!delivery) throw new Error('Delivery not found');

        await client.query(
            'UPDATE orders SET status = $1 WHERE order_id = $2',
            [status, delivery.order_id]
        );

        await client.query('COMMIT');
        res.json(delivery);
    } catch (err) {
        await client.query('ROLLBACK');
        console.error(err);
        res.status(500).json({ error: err.message || 'Server error updating delivery status' });
    } finally {
        client.release();
    }
};


// controllers/orderController.js
const db = require('../db');
const mockData = require('../mockData');

// GET /api/orders
exports.getOrders = async (req, res) => {
    try {
        let query = 'SELECT o.*, f.fuel_name FROM orders o JOIN fuel_type f ON o.fuel_id = f.fuel_id';
        let params = [];

        if (req.user.role !== 'admin') {
            query += ' WHERE o.user_id = $1';
            params.push(req.user.user_id);
        }
        
        query += ' ORDER BY o.created_at DESC';
        const result = await db.query(query, params);
        res.json(result.rows);
    } catch (err) {
        console.warn('DB Error fetching orders, falling back to mock data:', err.message);
        let orders = mockData.orders;
        if (req.user.role !== 'admin') {
            orders = orders.filter(o => o.user_id === req.user.user_id);
        }
        res.json(orders);
    }
};

// GET /api/orders/:id
exports.getOrderById = async (req, res) => {
    try {
        const result = await db.query(
            'SELECT o.*, f.fuel_name FROM orders o JOIN fuel_type f ON o.fuel_id = f.fuel_id WHERE o.order_id = $1',
            [req.params.id]
        );
        const order = result.rows[0];
        if (!order) return res.status(404).json({ error: 'Order not found' });
        res.json(order);
    } catch (err) {
        console.warn('DB Error fetching order by id, checking mock data:', err.message);
        const order = mockData.orders.find(o => o.order_id === parseInt(req.params.id));
        if (!order) return res.status(404).json({ error: 'Order not found' });
        res.json(order);
    }
};

// POST /api/orders - place new order
exports.createOrder = async (req, res) => {
    let client;
    try {
        client = await db.connect();
        const { fuel_id, quantity_litres, delivery_address, delivery_date, delivery_time, payment_mode } = req.body;
        
        await client.query('BEGIN');

        // Check fuel price and availability
        const fuelRes = await client.query('SELECT * FROM fuel_type WHERE fuel_id = $1', [fuel_id]);
        const fuel = fuelRes.rows[0];
        if (!fuel) throw new Error('Fuel type not found');

        const total_amount = (fuel.price_per_litre * quantity_litres).toFixed(2);

        // Create Order
        const orderRes = await client.query(
            `INSERT INTO orders (user_id, fuel_id, quantity_litres, total_amount, delivery_address, delivery_date, delivery_time, status) 
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
            [req.user.user_id, fuel_id, quantity_litres, total_amount, delivery_address, delivery_date, delivery_time, 'pending']
        );
        const newOrder = orderRes.rows[0];

        // Create Payment
        await client.query(
            'INSERT INTO payment (order_id, amount, payment_mode, payment_status) VALUES ($1, $2, $3, $4)',
            [newOrder.order_id, total_amount, payment_mode, payment_mode === 'online' ? 'completed' : 'pending']
        );

        // Create Delivery
        await client.query(
            'INSERT INTO delivery (order_id, status) VALUES ($1, $2)',
            [newOrder.order_id, 'pending']
        );

        await client.query('COMMIT');
        res.status(201).json(newOrder);
    } catch (err) {
        if (client) await client.query('ROLLBACK');
        console.warn('DB Error placing order, using mock mode:', err.message);
        
        // Mock implementation
        const { fuel_id, quantity_litres, delivery_address, delivery_date, delivery_time, payment_mode } = req.body;
        const fuel = mockData.fuels.find(f => f.fuel_id === fuel_id);
        const total_amount = ( (fuel ? fuel.price_per_litre : 100) * quantity_litres).toFixed(2);
        
        const newOrder = {
            order_id: mockData.idCnt++,
            user_id: req.user.user_id,
            fuel_id,
            fuel_name: fuel ? fuel.fuel_name : 'Unknown',
            quantity_litres,
            total_amount,
            delivery_address,
            delivery_date,
            delivery_time,
            status: 'pending',
            created_at: new Date().toISOString()
        };
        
        mockData.orders.push(newOrder);
        res.status(201).json(newOrder);
    } finally {
        if (client) client.release();
    }
};

// PATCH /api/orders/:id/status
exports.updateOrderStatus = async (req, res) => {
    let client;
    try {
        client = await db.connect();
        const { status } = req.body;
        await client.query('BEGIN');

        const result = await client.query(
            'UPDATE orders SET status = $1, updated_at = NOW() WHERE order_id = $2 RETURNING *',
            [status, req.params.id]
        );
        const order = result.rows[0];
        if (!order) throw new Error('Order not found');

        // Sync delivery status
        const deliveryMap = { confirmed: 'pending', assigned: 'assigned', in_transit: 'in_transit', delivered: 'delivered' };
        if (deliveryMap[status]) {
            await client.query('UPDATE delivery SET status = $1 WHERE order_id = $2', [deliveryMap[status], req.params.id]);
        }

        await client.query('COMMIT');
        res.json(order);
    } catch (err) {
        if (client) await client.query('ROLLBACK');
        console.warn('DB Error updating order status, updating mock data:', err.message);
        
        const orderIdx = mockData.orders.findIndex(o => o.order_id === parseInt(req.params.id));
        if (orderIdx === -1) return res.status(404).json({ error: 'Order not found' });
        
        mockData.orders[orderIdx].status = req.body.status;
        res.json(mockData.orders[orderIdx]);
    } finally {
        if (client) client.release();
    }
};

// DELETE /api/orders/:id
exports.cancelOrder = async (req, res) => {
    try {
        const result = await db.query(
            'UPDATE orders SET status = $1 WHERE order_id = $2 AND user_id = $3 RETURNING *',
            ['cancelled', req.params.id, req.user.user_id]
        );
        const order = result.rows[0];
        if (!order) return res.status(400).json({ error: 'Order not found or unauthorized' });
        res.json({ message: 'Order cancelled', order });
    } catch (err) {
        console.warn('DB Error cancelling order, updating mock data:', err.message);
        const orderIdx = mockData.orders.findIndex(o => o.order_id === parseInt(req.params.id) && o.user_id === req.user.user_id);
        if (orderIdx === -1) return res.status(400).json({ error: 'Order not found or unauthorized' });
        
        mockData.orders[orderIdx].status = 'cancelled';
        res.json({ message: 'Order cancelled', order: mockData.orders[orderIdx] });
    }
};



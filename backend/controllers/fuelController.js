// controllers/fuelController.js
const mockData = require('../mockData');
const db = require('../db');

// GET /api/fuels
exports.getFuels = async (req, res) => {
    try {
        const result = await db.query('SELECT fuel_id, fuel_name, price_per_litre, available_stock as stock FROM fuel_type ORDER BY fuel_id');
        res.json(result.rows);
    } catch (err) {
        console.warn('DB Error fetching fuels, falling back to mock data:', err.message);
        res.json(mockData.fuels);
    }
};

// GET /api/fuels/:id
exports.getFuelById = async (req, res) => {
    try {
        const result = await db.query('SELECT fuel_id, fuel_name, price_per_litre, available_stock as stock FROM fuel_type WHERE fuel_id = $1', [req.params.id]);
        if (result.rows.length === 0) return res.status(404).json({ error: 'Fuel not found' });
        res.json(result.rows[0]);
    } catch (err) {
        console.warn('DB Error fetching fuel by id, falling back to mock data:', err.message);
        const fuel = mockData.fuels.find(f => f.fuel_id === parseInt(req.params.id));
        if (!fuel) return res.status(404).json({ error: 'Fuel not found' });
        res.json(fuel);
    }
};

exports.createFuel = async (req, res) => {
    const { fuel_name, price_per_litre, available_stock } = req.body;
    try {
        const result = await db.query(
            'INSERT INTO fuel_type (fuel_name, price_per_litre, available_stock) VALUES ($1, $2, $3) RETURNING fuel_id, fuel_name, price_per_litre, available_stock as stock',
            [fuel_name, price_per_litre, available_stock]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.warn('DB Error creating fuel, saving to mock data:', err.message);
        const newFuel = { fuel_id: mockData.idCnt++, fuel_name, price_per_litre, stock: available_stock };
        mockData.fuels.push(newFuel);
        res.status(201).json(newFuel);
    }
};

exports.updateFuel = async (req, res) => {
    const { fuel_name, price_per_litre, stock } = req.body;
    try {
        const result = await db.query(
            'UPDATE fuel_type SET fuel_name = $1, price_per_litre = $2, available_stock = $3 WHERE fuel_id = $4 RETURNING fuel_id, fuel_name, price_per_litre, available_stock as stock',
            [fuel_name, price_per_litre, stock, req.params.id]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Fuel not found' });
        res.json(result.rows[0]);
    } catch (err) {
        console.warn('DB Error updating fuel, updating mock data:', err.message);
        const fuelIdx = mockData.fuels.findIndex(f => f.fuel_id === parseInt(req.params.id));
        if (fuelIdx === -1) return res.status(404).json({ error: 'Fuel not found' });
        mockData.fuels[fuelIdx] = { ...mockData.fuels[fuelIdx], fuel_name, price_per_litre, stock };
        res.json(mockData.fuels[fuelIdx]);
    }
};


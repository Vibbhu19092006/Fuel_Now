// server.js - Fuel Now Backend Entry Point
require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const path    = require('path');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
const frontendPath = path.join(process.cwd(), 'frontend');
app.use(express.static(frontendPath));

// API Routes
app.use('/api/auth',      require('./routes/auth'));
app.use('/api/orders',    require('./routes/orders'));
app.use('/api/delivery',  require('./routes/delivery'));
app.use('/api/payments',  require('./routes/payments'));
app.use('/api/feedback',  require('./routes/feedback'));
app.use('/api/admin',     require('./routes/admin'));
app.use('/api/fuels',     require('./routes/fuels'));

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'OK', app: 'Fuel Now' }));

// Serve frontend for all non-API routes
app.use((req, res) => {
    res.sendFile(path.join(frontendPath, 'index.html'));
});

// Global error handler
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Internal server error' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Fuel Now server running on port ${PORT}`));

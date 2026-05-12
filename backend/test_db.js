const { Client } = require('pg');
require('dotenv').config();

const client = new Client({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
});

console.log('Attempting to connect to:', process.env.DATABASE_URL.split('@')[1]);

client.connect()
    .then(() => {
        console.log('Connected!');
        return client.query('SELECT NOW()');
    })
    .then(res => {
        console.log('Result:', res.rows[0]);
        process.exit(0);
    })
    .catch(err => {
        console.error('Connection Error Details:', err);
        process.exit(1);
    });

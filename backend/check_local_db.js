const { Pool } = require('pg');

async function checkLocal() {
    const pool = new Pool({
        connectionString: 'postgresql://postgres:postgres@localhost:5432/postgres'
    });
    try {
        const res = await pool.query('SELECT 1');
        console.log('Local Postgres is accessible');
        const tables = await pool.query("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'");
        console.log('Tables:', tables.rows);
    } catch (err) {
        console.error('Local Postgres error:', err.message);
    } finally {
        pool.end();
    }
}

checkLocal();

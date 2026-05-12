const pool = require('./db');

async function checkUsers() {
    try {
        const res = await pool.query('SELECT user_id, email, role FROM users');
        console.log('Users in DB:', res.rows);
    } catch (err) {
        console.error('Error querying users:', err);
    } finally {
        pool.end();
    }
}

checkUsers();

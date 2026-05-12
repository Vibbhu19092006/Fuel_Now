// mockData.js - Shared in-memory data store
module.exports = {
    users: [
        { user_id: 1, name: 'Admin User', email: 'email@example.com', role: 'admin', is_active: true },
        { user_id: 2, name: 'Test Customer', email: 'test@gmail.com', role: 'customer', is_active: true },
        { user_id: 3, name: 'Delivery Boy', email: 'driver@gmail.com', role: 'delivery', is_active: true }
    ],
    orders: [
        { 
            order_id: 101, 
            user_id: 2, 
            fuel_id: 1, 
            fuel_name: 'Petrol', 
            quantity_litres: 20, 
            total_amount: 2090.00, 
            status: 'pending', 
            delivery_date: '2026-05-10', 
            payment_status: 'pending' 
        }
    ],
    deliveries: [
        { delivery_id: 501, order_id: 101, status: 'pending', driver_id: null }
    ],
    fuels: [
        { fuel_id: 1, fuel_name: 'Petrol', price_per_litre: 104.50, stock: 5000 },
        { fuel_id: 2, fuel_name: 'Diesel', price_per_litre: 93.20, stock: 3000 },
        { fuel_id: 3, fuel_name: 'CNG', price_per_litre: 75.00, stock: 1500 }
    ],
    idCnt: 1000
};

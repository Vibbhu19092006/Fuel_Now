-- Fuel Now Database Schema (PostgreSQL)

-- USE THIS IN NEON SQL EDITOR

DROP TABLE IF EXISTS feedback CASCADE;
DROP TABLE IF EXISTS delivery CASCADE;
DROP TABLE IF EXISTS payment CASCADE;
DROP TABLE IF EXISTS orders CASCADE;
DROP TABLE IF EXISTS inventory CASCADE;
DROP TABLE IF EXISTS fuel_type CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- 1. Users Table
CREATE TABLE users (
    user_id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    phone VARCHAR(20) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    address TEXT,
    role VARCHAR(20) DEFAULT 'customer' CHECK (role IN ('customer', 'delivery', 'admin')),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Fuel Types Table
CREATE TABLE fuel_type (
    fuel_id SERIAL PRIMARY KEY,
    fuel_name VARCHAR(50) NOT NULL,
    price_per_litre DECIMAL(10,2) NOT NULL,
    available_stock DECIMAL(15,2) DEFAULT 0,
    service_areas TEXT[] -- Array of cities/areas
);

-- 3. Inventory Table
CREATE TABLE inventory (
    inv_id SERIAL PRIMARY KEY,
    fuel_id INT REFERENCES fuel_type(fuel_id),
    quantity_litres DECIMAL(15,2) NOT NULL,
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_by INT REFERENCES users(user_id)
);

-- 4. Orders Table
CREATE TABLE orders (
    order_id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(user_id),
    fuel_id INT REFERENCES fuel_type(fuel_id),
    quantity_litres DECIMAL(10,2) NOT NULL,
    total_amount DECIMAL(12,2) NOT NULL,
    delivery_address TEXT NOT NULL,
    delivery_date DATE NOT NULL,
    delivery_time VARCHAR(20) NOT NULL,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'assigned', 'in_transit', 'delivered', 'cancelled')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. Payment Table
CREATE TABLE payment (
    payment_id SERIAL PRIMARY KEY,
    order_id INT REFERENCES orders(order_id) ON DELETE CASCADE,
    amount DECIMAL(12,2) NOT NULL,
    payment_mode VARCHAR(20) NOT NULL, -- 'cod', 'online'
    payment_status VARCHAR(20) DEFAULT 'pending',
    transaction_id VARCHAR(100),
    paid_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 6. Delivery Tracking Table
CREATE TABLE delivery (
    delivery_id SERIAL PRIMARY KEY,
    order_id INT REFERENCES orders(order_id) ON DELETE CASCADE,
    driver_id INT REFERENCES users(user_id),
    status VARCHAR(20) DEFAULT 'pending',
    current_location JSONB, -- { lat: 0.0, lng: 0.0, address: "" }
    picked_up_at TIMESTAMP,
    delivered_at TIMESTAMP,
    assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 7. Feedback Table
CREATE TABLE feedback (
    feedback_id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(user_id),
    order_id INT REFERENCES orders(order_id),
    rating INT CHECK (rating >= 1 AND rating <= 5),
    comment TEXT,
    category VARCHAR(50), -- 'delivery', 'quality', 'app'
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Initial Seed Data
INSERT INTO fuel_type (fuel_name, price_per_litre, available_stock, service_areas) VALUES
('Petrol', 104.50, 5000.00, ARRAY['Mumbai', 'Pune', 'Thane']),
('Diesel', 93.20, 8000.00, ARRAY['Mumbai', 'Navi Mumbai', 'Pune']),
('CNG', 75.00, 2000.00, ARRAY['Mumbai', 'Thane']);

-- Trigger for auto billing calculation can be added if needed

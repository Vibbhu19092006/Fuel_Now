-- ============================================================
-- FUEL NOW - Database Schema (PostgreSQL)
-- Normalized to 3NF | Uses JSONB, Arrays, Indexes
-- ============================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- FUEL_TYPE Table
-- ============================================================
CREATE TABLE fuel_type (
    fuel_id     SERIAL PRIMARY KEY,
    fuel_name   VARCHAR(50) NOT NULL UNIQUE,  -- 'Petrol', 'Diesel', 'CNG'
    price_per_litre NUMERIC(8,2) NOT NULL,
    available_stock NUMERIC(10,2) DEFAULT 0,
    service_areas   TEXT[],                   -- Array of serviceable pincodes
    created_at  TIMESTAMP DEFAULT NOW()
);

-- ============================================================
-- USERS Table
-- ============================================================
CREATE TABLE users (
    user_id     SERIAL PRIMARY KEY,
    name        VARCHAR(100) NOT NULL,
    email       VARCHAR(150) NOT NULL UNIQUE,
    phone       VARCHAR(15) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    address     TEXT,
    role        VARCHAR(20) DEFAULT 'customer' CHECK (role IN ('customer','admin','delivery')),
    is_active   BOOLEAN DEFAULT TRUE,
    created_at  TIMESTAMP DEFAULT NOW()
);

-- ============================================================
-- ADMIN Table (extends users for admin-specific data)
-- ============================================================
CREATE TABLE admin (
    admin_id    SERIAL PRIMARY KEY,
    user_id     INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    permissions JSONB DEFAULT '{"manage_users":true,"manage_orders":true,"manage_inventory":true,"view_reports":true}',
    created_at  TIMESTAMP DEFAULT NOW()
);

-- ============================================================
-- INVENTORY Table
-- ============================================================
CREATE TABLE inventory (
    inventory_id    SERIAL PRIMARY KEY,
    fuel_id         INT NOT NULL REFERENCES fuel_type(fuel_id) ON DELETE CASCADE,
    quantity_litres NUMERIC(10,2) NOT NULL,
    last_updated    TIMESTAMP DEFAULT NOW(),
    updated_by      INT REFERENCES users(user_id),
    notes           TEXT
);

-- ============================================================
-- ORDERS Table
-- ============================================================
CREATE TABLE orders (
    order_id        SERIAL PRIMARY KEY,
    user_id         INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    fuel_id         INT NOT NULL REFERENCES fuel_type(fuel_id),
    quantity_litres NUMERIC(8,2) NOT NULL CHECK (quantity_litres > 0),
    delivery_address TEXT NOT NULL,
    delivery_date   DATE NOT NULL,
    delivery_time   VARCHAR(20),               -- 'morning','afternoon','evening'
    status          VARCHAR(30) DEFAULT 'pending'
                    CHECK (status IN ('pending','confirmed','assigned','in_transit','delivered','cancelled')),
    total_amount    NUMERIC(10,2) NOT NULL,
    metadata        JSONB DEFAULT '{}',        -- flexible: special instructions, GPS coords, etc.
    created_at      TIMESTAMP DEFAULT NOW(),
    updated_at      TIMESTAMP DEFAULT NOW()
);

-- ============================================================
-- DELIVERY Table
-- ============================================================
CREATE TABLE delivery (
    delivery_id     SERIAL PRIMARY KEY,
    order_id        INT NOT NULL REFERENCES orders(order_id) ON DELETE CASCADE,
    driver_id       INT REFERENCES users(user_id),  -- delivery role user
    assigned_at     TIMESTAMP,
    picked_up_at    TIMESTAMP,
    delivered_at    TIMESTAMP,
    current_location JSONB,                    -- {lat, lng, address}
    status          VARCHAR(30) DEFAULT 'pending'
                    CHECK (status IN ('pending','assigned','picked_up','in_transit','delivered','failed')),
    notes           TEXT
);

-- ============================================================
-- PAYMENT Table
-- ============================================================
CREATE TABLE payment (
    payment_id      SERIAL PRIMARY KEY,
    order_id        INT NOT NULL REFERENCES orders(order_id) ON DELETE CASCADE,
    user_id         INT NOT NULL REFERENCES users(user_id),
    amount          NUMERIC(10,2) NOT NULL,
    payment_mode    VARCHAR(20) NOT NULL CHECK (payment_mode IN ('online','offline','cod')),
    payment_status  VARCHAR(20) DEFAULT 'pending'
                    CHECK (payment_status IN ('pending','completed','failed','refunded')),
    transaction_id  VARCHAR(100) UNIQUE,
    payment_details JSONB DEFAULT '{}',        -- gateway response, card last4, etc.
    paid_at         TIMESTAMP,
    created_at      TIMESTAMP DEFAULT NOW()
);

-- ============================================================
-- FEEDBACK Table
-- ============================================================
CREATE TABLE feedback (
    feedback_id     SERIAL PRIMARY KEY,
    user_id         INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    order_id        INT REFERENCES orders(order_id) ON DELETE SET NULL,
    rating          INT CHECK (rating BETWEEN 1 AND 5),
    comment         TEXT,
    category        VARCHAR(50) DEFAULT 'general',  -- 'delivery','fuel_quality','app','general'
    created_at      TIMESTAMP DEFAULT NOW()
);

-- ============================================================
-- INDEXES for performance
-- ============================================================
CREATE INDEX idx_orders_user_id      ON orders(user_id);
CREATE INDEX idx_orders_status       ON orders(status);
CREATE INDEX idx_orders_created_at   ON orders(created_at DESC);
CREATE INDEX idx_delivery_order_id   ON delivery(order_id);
CREATE INDEX idx_delivery_driver_id  ON delivery(driver_id);
CREATE INDEX idx_payment_order_id    ON payment(order_id);
CREATE INDEX idx_feedback_user_id    ON feedback(user_id);
CREATE INDEX idx_users_email         ON users(email);
CREATE INDEX idx_orders_metadata     ON orders USING GIN(metadata);  -- JSONB index

-- ============================================================
-- SEED DATA
-- ============================================================
INSERT INTO fuel_type (fuel_name, price_per_litre, available_stock, service_areas) VALUES
('Petrol', 102.50, 5000.00, ARRAY['600001','600002','600003','600004','600005']),
('Diesel', 89.75,  8000.00, ARRAY['600001','600002','600003','600006','600007']),
('CNG',    75.00,  3000.00, ARRAY['600001','600003','600005','600008']);

-- Default admin user (password: Admin@123 - bcrypt hashed)
INSERT INTO users (name, email, phone, password_hash, role) VALUES
('Super Admin', 'admin@fuelnow.com', '9000000000',
 '$2b$10$Au.SZPtYF1L3Sa7MkyjXKOAJ0dsDvqbIwShk5BiunNhwUvvvaOJhq', 'admin');

INSERT INTO admin (user_id) VALUES (1);

INSERT INTO inventory (fuel_id, quantity_litres, updated_by) VALUES
(1, 5000.00, 1),
(2, 8000.00, 1),
(3, 3000.00, 1);

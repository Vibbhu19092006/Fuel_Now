-- ============================================================
-- FUEL NOW - Advanced SQL Queries
-- Joins, Subqueries, CTEs, Window Functions, Transactions
-- ============================================================

-- ============================================================
-- 1. ORDER REPORT - JOIN across 5 tables
-- ============================================================
SELECT
    o.order_id,
    u.name          AS customer_name,
    u.email,
    u.phone,
    ft.fuel_name,
    o.quantity_litres,
    o.total_amount,
    o.delivery_address,
    o.delivery_date,
    o.status        AS order_status,
    p.payment_mode,
    p.payment_status,
    d.status        AS delivery_status,
    CONCAT(drv.name) AS driver_name,
    o.created_at
FROM orders o
JOIN users u         ON o.user_id = u.user_id
JOIN fuel_type ft    ON o.fuel_id = ft.fuel_id
LEFT JOIN payment p  ON o.order_id = p.order_id
LEFT JOIN delivery d ON o.order_id = d.order_id
LEFT JOIN users drv  ON d.driver_id = drv.user_id
ORDER BY o.created_at DESC;

-- ============================================================
-- 2. CTE - Monthly Revenue Summary
-- ============================================================
WITH monthly_revenue AS (
    SELECT
        DATE_TRUNC('month', p.paid_at) AS month,
        ft.fuel_name,
        COUNT(o.order_id)              AS total_orders,
        SUM(o.quantity_litres)         AS total_litres,
        SUM(p.amount)                  AS revenue
    FROM payment p
    JOIN orders o    ON p.order_id = o.order_id
    JOIN fuel_type ft ON o.fuel_id = ft.fuel_id
    WHERE p.payment_status = 'completed'
    GROUP BY 1, 2
),
cumulative AS (
    SELECT *,
        SUM(revenue) OVER (PARTITION BY fuel_name ORDER BY month) AS cumulative_revenue
    FROM monthly_revenue
)
SELECT * FROM cumulative ORDER BY month DESC, revenue DESC;

-- ============================================================
-- 3. WINDOW FUNCTION - Customer Order Ranking
-- ============================================================
SELECT
    u.name,
    u.email,
    COUNT(o.order_id)   AS total_orders,
    SUM(o.total_amount) AS total_spent,
    RANK() OVER (ORDER BY SUM(o.total_amount) DESC) AS spending_rank,
    DENSE_RANK() OVER (ORDER BY COUNT(o.order_id) DESC) AS order_count_rank
FROM users u
JOIN orders o ON u.user_id = o.user_id
WHERE u.role = 'customer'
GROUP BY u.user_id, u.name, u.email;

-- ============================================================
-- 4. SUBQUERY - Orders above average amount
-- ============================================================
SELECT o.order_id, u.name, o.total_amount, ft.fuel_name
FROM orders o
JOIN users u      ON o.user_id = u.user_id
JOIN fuel_type ft ON o.fuel_id = ft.fuel_id
WHERE o.total_amount > (
    SELECT AVG(total_amount) FROM orders WHERE status != 'cancelled'
)
ORDER BY o.total_amount DESC;

-- ============================================================
-- 5. DELIVERY PERFORMANCE - Window Function
-- ============================================================
SELECT
    drv.name AS driver_name,
    COUNT(d.delivery_id) AS total_deliveries,
    COUNT(CASE WHEN d.status = 'delivered' THEN 1 END) AS completed,
    ROUND(AVG(EXTRACT(EPOCH FROM (d.delivered_at - d.assigned_at))/3600), 2) AS avg_hours,
    ROW_NUMBER() OVER (ORDER BY COUNT(CASE WHEN d.status='delivered' THEN 1 END) DESC) AS performance_rank
FROM delivery d
JOIN users drv ON d.driver_id = drv.user_id
GROUP BY drv.user_id, drv.name;

-- ============================================================
-- 6. INVENTORY ALERT - Subquery with EXISTS
-- ============================================================
SELECT ft.fuel_name, i.quantity_litres, ft.price_per_litre
FROM fuel_type ft
JOIN inventory i ON ft.fuel_id = i.fuel_id
WHERE EXISTS (
    SELECT 1 FROM orders o
    WHERE o.fuel_id = ft.fuel_id
      AND o.status IN ('pending','confirmed')
      AND o.quantity_litres > i.quantity_litres * 0.1
);

-- ============================================================
-- 7. FEEDBACK SUMMARY - CTE + Aggregation
-- ============================================================
WITH feedback_stats AS (
    SELECT
        ft.fuel_name,
        AVG(f.rating)::NUMERIC(3,2) AS avg_rating,
        COUNT(f.feedback_id)         AS total_reviews,
        COUNT(CASE WHEN f.rating >= 4 THEN 1 END) AS positive_reviews
    FROM feedback f
    JOIN orders o    ON f.order_id = o.order_id
    JOIN fuel_type ft ON o.fuel_id = ft.fuel_id
    GROUP BY ft.fuel_name
)
SELECT *, ROUND(positive_reviews * 100.0 / NULLIF(total_reviews,0), 1) AS satisfaction_pct
FROM feedback_stats ORDER BY avg_rating DESC;

-- ============================================================
-- 8. TRANSACTION - Place Order with Inventory Deduction
-- ============================================================
BEGIN;

    -- Insert order
    INSERT INTO orders (user_id, fuel_id, quantity_litres, delivery_address, delivery_date, total_amount)
    VALUES (1, 1, 10.0, '123 Main St, Chennai', CURRENT_DATE + 1, 1025.00)
    RETURNING order_id;

    -- Deduct inventory
    UPDATE inventory
    SET quantity_litres = quantity_litres - 10.0,
        last_updated = NOW()
    WHERE fuel_id = 1
      AND quantity_litres >= 10.0;

    -- Verify deduction happened
    DO $$
    BEGIN
        IF NOT FOUND THEN
            RAISE EXCEPTION 'Insufficient inventory';
        END IF;
    END $$;

    -- Insert payment record
    INSERT INTO payment (order_id, user_id, amount, payment_mode)
    VALUES (currval('orders_order_id_seq'), 1, 1025.00, 'online');

COMMIT;

-- ============================================================
-- 9. UPDATE ORDER STATUS with ROLLBACK safety
-- ============================================================
BEGIN;
    UPDATE orders SET status = 'confirmed', updated_at = NOW()
    WHERE order_id = 1 AND status = 'pending';

    INSERT INTO delivery (order_id, status)
    VALUES (1, 'pending');
COMMIT;

-- ============================================================
-- 10. PAYMENT REPORT - Summary with ROLLUP
-- ============================================================
SELECT
    COALESCE(payment_mode, 'TOTAL') AS payment_mode,
    COALESCE(payment_status, 'ALL') AS payment_status,
    COUNT(*)                         AS transactions,
    SUM(amount)                      AS total_amount
FROM payment
GROUP BY ROLLUP(payment_mode, payment_status)
ORDER BY payment_mode, payment_status;

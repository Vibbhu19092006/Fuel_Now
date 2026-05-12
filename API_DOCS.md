# Fuel Now - API Documentation

## Base URL
```
http://localhost:5000/api
```

## Authentication
All protected routes require a JWT token in the Authorization header:
```
Authorization: Bearer <token>
```

---

## Auth Endpoints

### POST /auth/register
Register a new customer account.

**Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "phone": "9876543210",
  "password": "secret123",
  "address": "123 Main St, Chennai 600001"
}
```
**Response:** `{ token, user }`

---

### POST /auth/login
Login with email and password.

**Body:**
```json
{ "email": "john@example.com", "password": "secret123" }
```
**Response:** `{ token, user }`

---

### GET /auth/me  🔒
Get current authenticated user profile.

---

## Fuel Endpoints

### GET /fuels
Get all fuel types with current stock.

**Response:**
```json
[{ "fuel_id": 1, "fuel_name": "Petrol", "price_per_litre": 102.50, "stock": 4990.0, "service_areas": ["600001","600002"] }]
```

### POST /fuels  🔒 Admin
Create a new fuel type.

### PATCH /fuels/:id  🔒 Admin
Update fuel price or service areas.

---

## Order Endpoints

### GET /orders  🔒
- Customer: returns their own orders
- Admin: returns all orders

**Response includes:** order details, fuel info, payment status, delivery status, driver info

---

### GET /orders/:id  🔒
Get single order with full details.

---

### POST /orders  🔒 Customer
Place a new fuel order. Automatically deducts inventory and creates payment + delivery records.

**Body:**
```json
{
  "fuel_id": 1,
  "quantity_litres": 20,
  "delivery_address": "456 Park Ave, Chennai 600002",
  "delivery_date": "2024-12-25",
  "delivery_time": "morning",
  "payment_mode": "online",
  "metadata": { "special_instructions": "Call before delivery" }
}
```

**Transaction flow:**
1. BEGIN
2. Lock inventory row (FOR UPDATE)
3. Validate sufficient stock
4. Insert order
5. Deduct inventory
6. Create payment record
7. Create delivery record
8. COMMIT (or ROLLBACK on any failure)

---

### PATCH /orders/:id/status  🔒 Admin
Update order status. Automatically syncs delivery status.

**Body:** `{ "status": "confirmed" | "assigned" | "in_transit" | "delivered" | "cancelled" }`

---

### DELETE /orders/:id  🔒 Customer
Cancel a pending order. Restores inventory automatically.

---

## Delivery Endpoints

### GET /delivery  🔒 Admin/Driver
Get deliveries. Drivers see only their assigned deliveries.

---

### PATCH /delivery/:id/assign  🔒 Admin
Assign a driver to a delivery.

**Body:** `{ "driver_id": 5 }`

---

### PATCH /delivery/:id/status  🔒 Admin/Driver
Update delivery status with optional GPS location.

**Body:**
```json
{
  "status": "in_transit",
  "current_location": { "lat": 13.0827, "lng": 80.2707, "address": "Anna Nagar, Chennai" }
}
```

**Status flow:** `pending → assigned → picked_up → in_transit → delivered`

---

## Payment Endpoints

### GET /payments  🔒
Get payment records. Customers see their own; admins see all.

---

### POST /payments/:orderId/process  🔒 Customer
Process payment for an order.

**Body:**
```json
{
  "payment_mode": "online",
  "transaction_id": "TXN1234567890",
  "payment_details": { "method": "upi", "upi_id": "john@upi" }
}
```

---

## Feedback Endpoints

### GET /feedback  🔒
Get feedback. Customers see their own; admins see all.

---

### POST /feedback  🔒 Customer
Submit feedback for a delivered order.

**Body:**
```json
{
  "order_id": 1,
  "rating": 5,
  "comment": "Excellent service!",
  "category": "delivery"
}
```

---

## Admin Endpoints  🔒 Admin Only

### GET /admin/users
All users with order count and total spent.

### PATCH /admin/users/:id/toggle
Activate or deactivate a user account.

### GET /admin/inventory
Current inventory levels for all fuel types.

### PATCH /admin/inventory/:fuelId
Update fuel stock quantity.

**Body:** `{ "quantity_litres": 5000 }`

### GET /admin/drivers
All delivery personnel with performance stats.

### GET /admin/reports/summary
Dashboard summary using CTEs and window functions.

**Response:**
```json
{
  "total_orders": 150,
  "delivered": 120,
  "cancelled": 10,
  "pending": 20,
  "total_revenue": 153750.00,
  "total_users": 45,
  "drivers": 5,
  "fuel_breakdown": [...]
}
```

### GET /admin/reports/orders
Filtered order report.

**Query params:** `from`, `to`, `status`

---

## Error Responses

All errors follow this format:
```json
{ "error": "Error message here" }
```

| Status | Meaning |
|--------|---------|
| 400 | Bad request / validation error |
| 401 | Unauthorized (no/invalid token) |
| 403 | Forbidden (insufficient role) |
| 404 | Resource not found |
| 409 | Conflict (duplicate email/phone) |
| 500 | Internal server error |

---

## Roles

| Role | Access |
|------|--------|
| `customer` | Place orders, view own data, submit feedback |
| `admin` | Full access to all endpoints |
| `delivery` | View assigned deliveries, update delivery status |

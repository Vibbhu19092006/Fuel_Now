# ⛽ Fuel Now - Fuel Delivery Portal

A full-stack web application for on-demand fuel delivery built with Node.js, Express, PostgreSQL, and vanilla JavaScript.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Backend | Node.js, Express.js |
| Database | PostgreSQL |
| Auth | JWT (JSON Web Tokens) |
| Password | bcryptjs |

## Project Structure

```
FSD-PROJECT/
├── backend/
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── orderController.js
│   │   ├── deliveryController.js
│   │   ├── paymentController.js
│   │   ├── feedbackController.js
│   │   ├── adminController.js
│   │   └── fuelController.js
│   ├── middleware/
│   │   └── auth.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── orders.js
│   │   ├── delivery.js
│   │   ├── payments.js
│   │   ├── feedback.js
│   │   ├── admin.js
│   │   └── fuels.js
│   ├── db.js
│   ├── server.js
│   ├── .env
│   └── package.json
├── frontend/
│   ├── css/style.css
│   ├── js/
│   │   ├── api.js
│   │   ├── app.js
│   │   └── admin.js
│   ├── pages/admin.html
│   └── index.html
├── database/
│   ├── schema.sql
│   └── queries.sql
├── API_DOCS.md
└── README.md
```

## Setup Instructions

### 1. PostgreSQL Setup

```sql
CREATE DATABASE fuelnow_db;
\c fuelnow_db
\i database/schema.sql
```

### 2. Backend Setup

```bash
cd backend
# Edit .env with your DB credentials
npm install
npm start
```

### 3. Access the App

- User Portal: http://localhost:5000
- Admin Dashboard: http://localhost:5000/pages/admin.html

### Default Admin Credentials
- Email: `admin@fuelnow.com`
- Password: `Admin@123`

> **Note:** The admin password hash in schema.sql is a placeholder. Generate a real hash:
> ```js
> const bcrypt = require('bcryptjs');
> bcrypt.hash('Admin@123', 10).then(console.log);
> ```
> Then update the INSERT statement in schema.sql.

---

## Database Design

### Tables (Normalized to 3NF)
- **users** - All users (customers, admins, drivers)
- **admin** - Admin-specific data with JSONB permissions
- **fuel_type** - Fuel catalog with PostgreSQL Arrays for service areas
- **inventory** - Stock levels per fuel type
- **orders** - Customer orders with JSONB metadata
- **delivery** - Delivery tracking with JSONB location data
- **payment** - Payment records with JSONB gateway details
- **feedback** - Customer ratings and comments

### Advanced PostgreSQL Features Used
- **JSONB** - Order metadata, delivery location, payment details, admin permissions
- **Arrays** - Service areas in fuel_type table
- **GIN Index** - On orders.metadata JSONB column
- **FOR UPDATE** - Row-level locking in order placement
- **ROLLUP** - Payment summary reports
- **Window Functions** - RANK, DENSE_RANK, ROW_NUMBER in reports
- **CTEs** - Monthly revenue, summary reports

### ACID & Transaction Handling
- Order placement: BEGIN → lock inventory → insert order → deduct stock → create payment → create delivery → COMMIT
- Order cancellation: BEGIN → cancel order → restore inventory → COMMIT
- Payment processing: BEGIN → update payment → confirm order → COMMIT

---

## Features

### Customer Portal
- Register / Login with JWT authentication
- Browse fuel types with live pricing
- Place orders with date/time/address selection
- Real-time order tracking with step indicator
- Payment history
- Submit feedback with star ratings

### Admin Dashboard
- Overview stats (orders, revenue, users, pending)
- User management (activate/deactivate)
- Order management with status updates
- Delivery assignment to drivers
- Inventory management with visual stock bars
- Payment records
- Customer feedback view
- Filterable order reports

### Security
- Passwords hashed with bcrypt (salt rounds: 10)
- JWT tokens with expiry
- Role-based access control (customer/admin/delivery)
- SQL injection prevention via parameterized queries
- CORS enabled

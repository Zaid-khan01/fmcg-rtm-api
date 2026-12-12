
# FMCG Route-to-Market (RTM) API

A RESTful backend application for managing FMCG distribution operations, including sales representatives, beat planning, retail outlet visits, inventory, and order placement.

Built using **Node.js, Express.js, and MySQL**.

## 1. Business Overview

In FMCG distribution, sales representatives visit retail outlets according to predefined daily routes called *beats*. During these visits, they check in at stores and place orders based on product availability and outlet credit limits.

This API automates three core operations:

- **Beat Planning:** Retrieves daily outlet assignments and sorts outlets by distance.
- **Store Check-in:** Verifies the representative's location within a 500-metre radius.
- **Order Management:** Validates visits, product stock, and credit limits before confirming orders.

## 2. Key Features

- Date-based beat planning for sales representatives.
- Outlet visit tracking with daily visit status.
- Distance calculation using the Haversine formula.
- GPS-based check-in with a 500-metre geofence.
- Same-day check-in requirement before order placement.
- Product SKU and stock validation.
- Outlet credit limit validation.
- Transaction-based order processing with automatic stock and due updates.

## 3. Technology Stack

| Technology | Purpose |
|---|---|
| Node.js | Backend runtime |
| Express.js | REST API framework |
| MySQL | Relational database |
| mysql2 | Database connectivity |
| JavaScript | Application logic |
| dotenv | Environment configuration |
| Supertest | API testing |
| Node.js Test Runner | Automated tests |

**Database:** Raw SQL queries using `mysql2/promise` without an ORM.

## 4. Project Structure

```text
fmcg-rtm-api/
│
├── database/
│   ├── schema.sql
│   └── seed.js
│
├── src/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── beatController.js
│   │   ├── orderController.js
│   │   └── visitController.js
│   ├── routes/
│   │   ├── beatRoutes.js
│   │   ├── orderRoutes.js
│   │   └── visitRoutes.js
│   ├── services/
│   │   ├── beatPlannerService.js
│   │   ├── orderService.js
│   │   └── visitService.js
│   └── utils/
│       └── distance.js
│
├── tests/
│   ├── beat.test.js
│   ├── order.test.js
│   └── visit.test.js
│
├── .env.example
├── .gitignore
├── app.js
├── server.js
├── package.json
└── README.md
```

### Architecture

The application follows a layered architecture:

- **Routes:** Define API endpoints.
- **Controllers:** Handle requests, input validation, and responses.
- **Services:** Contain core business logic.
- **Config:** Manages MySQL connection pooling.
- **Utils:** Contains reusable helper functions.
- **Database:** Stores schema and seed scripts.
- **Tests:** Verify API functionality.

## 5. Database Design

The application uses MySQL with eight relational tables.

| Table | Purpose |
|---|---|
| distributors | Distributor information |
| sales_reps | Sales representative details |
| beats | Daily beat assignments |
| outlets | Retail outlet and credit details |
| products | Product, SKU, price, and stock |
| visits | Store check-in records |
| orders | Order details |
| order_items | Products included in each order |

**Relationships:**
- Distributor → Sales Representatives
- Sales Representative → Beats
- Beat → Outlets
- Distributor → Products
- Sales Representative → Visits
- Outlet → Orders
- Order → Order Items

Primary keys, foreign keys, unique constraints, and indexes maintain data integrity and support efficient queries.

## 6. API Documentation

**Base URL**

```text
http://localhost:5000/api/v1
```

### 6.1 Get Beat Plan

`GET /reps/:repId/beat-plan`

**Query Parameters**

| Parameter | Required | Description |
|---|---|---|
| date | Yes | Date in YYYY-MM-DD format |
| lat | No | Representative's latitude |
| lng | No | Representative's longitude |

Both coordinates must be provided together.

**Example Request**

```http
GET /api/v1/reps/rep_1/beat-plan?date=2026-12-14&lat=28.6139&lng=77.2090
```

**Example Response — 200 OK**

```json
{
  "date": "2026-12-14",
  "day_of_week": "MONDAY",
  "beat": {
    "id": "beat_1",
    "name": "North Delhi Beat",
    "outlets": [
      {
        "id": "out_1",
        "name": "Sharma General Store",
        "lat": 28.6139,
        "lng": 77.209,
        "credit_limit": 10000,
        "current_due": 1000,
        "visited_today": false,
        "distance_from_rep_meters": 0
      }
    ]
  }
}
```

**Status Codes:** `200` Success, `400` Invalid input, `404` Representative not found.

If no beat is scheduled, `"beat": null` is returned.

### 6.2 Store Check-in

`POST /visits/check-in`

**Request Body**

```json
{
  "sales_rep_id": "rep_1",
  "outlet_id": "out_1",
  "lat": 28.6139,
  "lng": 77.2090
}
```

**Example Response — 201 Created**

```json
{
  "visit_id": "generated-visit-uuid",
  "sales_rep_id": "rep_1",
  "outlet_id": "out_1",
  "outlet_name": "Sharma General Store",
  "distance_meters": 0,
  "message": "Check-in successful"
}
```

**Business Rules**
- Representative and outlet must exist.
- Coordinates must be valid.
- Distance must not exceed 500 metres.
- Successful visits are saved in the database.

**Status Codes:** `201` Success, `400` Invalid input or outside geofence, `404` Entity not found.

### 6.3 Place an Order

`POST /orders`

**Request Body**

```json
{
  "sales_rep_id": "rep_1",
  "outlet_id": "out_1",
  "items": [
    {
      "sku_code": "SKU001",
      "qty": 2
    },
    {
      "sku_code": "SKU002",
      "qty": 3
    }
  ]
}
```

**Example Response — 201 Created**

```json
{
  "order_id": "generated-order-uuid",
  "outlet_id": "out_1",
  "sales_rep_id": "rep_1",
  "status": "confirmed",
  "total_amount": 70,
  "items": [
    {
      "sku_code": "SKU001",
      "name": "Biscuit Pack",
      "qty": 2,
      "unit_price": 20
    },
    {
      "sku_code": "SKU002",
      "name": "Chips Packet",
      "qty": 3,
      "unit_price": 10
    }
  ],
  "message": "Order placed successfully"
}
```

**Business Rules**

1. A same-day check-in is mandatory.
2. All product SKUs must exist.
3. Quantities must be positive integers.
4. Sufficient product stock must be available.
5. Current due plus order amount must not exceed the credit limit.
6. Duplicate SKU entries are combined.
7. Stock and outlet due are updated only after successful validation.

**Possible Error Codes**

| Error Code | Description |
|---|---|
| CHECK_IN_REQUIRED | No same-day check-in |
| INVALID_SKU | Product not found |
| INSUFFICIENT_STOCK | Requested quantity exceeds stock |
| CREDIT_LIMIT_EXCEEDED | Outlet credit limit exceeded |
| ORDER_FAILED | Unexpected order processing error |

**Status Codes:** `201` Success, `400` Validation or business rule failure, `404` Outlet not found.

## 7. Technical Implementation

### Haversine Formula

Used to calculate geographical distance between the representative and an outlet. The Earth's radius is considered 6,371,000 metres.

### MySQL Transactions

Order placement uses a single database transaction:

1. Lock the outlet and product records.
2. Verify same-day check-in.
3. Validate SKU availability, stock, and credit limit.
4. Insert order and order items.
5. Deduct product stock and update outlet due.
6. Commit the transaction.

If any operation fails, the transaction is rolled back to prevent partial database updates.

`SELECT ... FOR UPDATE` helps prevent conflicting concurrent updates.

### Parameterized Queries

All user-provided values are passed through parameterized SQL queries using `mysql2`, reducing SQL injection risks.

## 8. Installation and Setup

### Prerequisites

- Node.js (18 or newer)
- MySQL Server (8.0 recommended)
- npm

### Step 1: Clone the Repository

```bash
git clone https://github.com/Zaid-khan01/fmcg-rtm-api.git
cd fmcg-rtm-api
```

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Configure Environment Variables

Create a `.env` file in the project root.

```env
PORT=5000

DB_HOST=localhost
DB_USER=your_mysql_username
DB_PASSWORD=your_mysql_password
DB_NAME=fmcg_rtm
DB_PORT=3306
```

### Step 4: Create Database Tables

Execute the schema file:

```bash
mysql -u your_mysql_username -p < database/schema.sql
```

### Step 5: Insert Sample Data

```bash
npm run seed
```

The seed script creates:

- 1 distributor
- 2 sales representatives
- 2 beats on different weekdays
- 5 retail outlets
- 5 products

**Note:** The seed script deletes existing application records before inserting sample data. Use it only with a development or test database.

## 9. Run the Application

Development mode:

```bash
npm run dev
```

Production mode:

```bash
npm start
```

Server URL:

```text
http://localhost:5000
```

**Health Check**

`GET /`

```json
{
  "message": "FMCG RTM API is running"
}
```

## 10. Automated Testing

The project uses Node.js's built-in test runner and Supertest.

Run tests:

```bash
npm test
```

The tests cover:

- Beat plan and input validation.
- Date and coordinate validation.
- Order request validation.
- Invalid SKU handling.
- Geofenced check-in.
- Successful store check-in.
- Unknown sales representative handling.

For a separate test database:

```bash
node --env-file=.env.test --test tests/*.test.js
```

Ensure the test database is configured and seeded before running tests. Never use a production database for automated tests.

## 11. Sample Seed Data

| Entity | Sample Data |
|---|---|
| Distributor | ABC Distributors |
| Representative 1 | Rahul Sharma |
| Representative 2 | Aman Verma |
| Beat 1 | North Delhi Beat — Monday |
| Beat 2 | South Delhi Beat — Tuesday |

| SKU | Product | Unit Price | Stock |
|---|---|---:|---:|
| SKU001 | Biscuit Pack | 20.00 | 100 |
| SKU002 | Chips Packet | 10.00 | 200 |
| SKU003 | Cold Drink | 40.00 | 80 |
| SKU004 | Chocolate Bar | 30.00 | 150 |
| SKU005 | Juice Pack | 25.00 | 120 |

## 12. Future Improvements

- Authentication and role-based authorization.
- Advanced beat scheduling and route optimization.
- Order history and sales reporting.
- Swagger/OpenAPI documentation.
- Docker-based deployment.

---

**Repository:** [FMCG Route-to-Market API](https://github.com/Zaid-khan01/fmcg-rtm-api)

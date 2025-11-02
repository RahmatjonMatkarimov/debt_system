# Setup Guide

## Prerequisites

1. **Node.js** (v14 or higher)
2. **PostgreSQL** database

## Installation Steps

### 1. Install Dependencies

```bash
npm install
```

### 2. Database Setup

Create a PostgreSQL database:

```bash
createdb multi_shop_db
```

Or using psql:
```sql
CREATE DATABASE multi_shop_db;
```

### 3. Environment Configuration

Create a `.env` file in the root directory:

```env
# Server Configuration
PORT=3000
NODE_ENV=development

# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=multi_shop_db
DB_USER=postgres
DB_PASSWORD=your_password

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_change_in_production
JWT_EXPIRES_IN=7d

# Email Configuration (Default SMTP - can be overridden per shop)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
```

### 4. Run Database Migrations

```bash
npm run migrate
```

This will create all necessary tables:
- shops
- users
- customers
- debts
- reminders

### 5. Start the Application

Development mode (with auto-reload):
```bash
npm run dev
```

Production mode:
```bash
npm start
```

## API Documentation

Once the server is running, visit:
- **Swagger UI**: http://localhost:3000/api-docs
- **Health Check**: http://localhost:3000/health

## Getting Started

### 1. Register a Shop

POST `/api/auth/register`

```json
{
  "name": "Dokon Nomi",
  "owner": "Ism Familiya",
  "phone": "+998901234567",
  "email": "shop@example.com",
  "smtp_app_password": "your_gmail_app_password",
  "username": "shop_owner",
  "password": "password123"
}
```

**Note**: For Gmail, you need to:
1. Enable 2-Step Verification
2. Generate an App Password (Google Account > Security > App Passwords)
3. Use that App Password as `smtp_app_password`

### 2. Login

POST `/api/auth/login`

```json
{
  "username": "shop_owner",
  "password": "password123"
}
```

You'll receive a JWT token. Use it in the `Authorization` header:
```
Authorization: Bearer <your_token>
```

### 3. Add a Customer

POST `/api/customers`

```json
{
  "name": "Mijoz Ismi",
  "phone": "+998901234567",
  "email": "customer@example.com"
}
```

### 4. Add/Update Debt

POST `/api/debts`

```json
{
  "customer_id": 1,
  "amount": 150000.00,
  "taken_at": "2024-01-15",
  "due_at": "2024-02-15T10:00:00Z",
  "notes": "Qarz xulosa"
}
```

**Important**: 
- If the customer already has an active debt, it will be updated (not create a new one)
- If the due date is at least 5 hours away, an email reminder will be automatically scheduled 1 hour before the due date

## Features

### Automatic Reminders

- Reminders are automatically scheduled when a debt is created/updated
- Email is sent 1 hour before the due date (only if due date is at least 5 hours away)
- Uses the shop's SMTP credentials (email and app password)
- Reminders are processed by cron jobs that check the database every minute

### Debt Status Management

- **active**: Debt is active and not yet due
- **paid**: Debt has been paid
- **overdue**: Debt is past due date

Status is automatically updated to `overdue` by a cron job that runs every hour.

## Troubleshooting

### Database Connection Issues
- Verify PostgreSQL is running
- Check database credentials in `.env`
- Ensure database exists

### Email Not Sending
- Verify shop's SMTP app password is correct
- Check if email service supports the SMTP host/port
- For Gmail, ensure 2-Step Verification is enabled and App Password is used

### Reminders Not Working
- Verify cron service is running (starts automatically with server)
- Check database for pending reminders: `SELECT * FROM reminders WHERE status = 'pending'`
- Check server logs for errors


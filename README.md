# Multi-Shop Debt Management System

Multi-shop debt management system with automated email reminders.

## Features

- Shop registration and authentication (JWT)
- Customer management per shop
- Debt tracking with status (active, paid, overdue)
- Automated email reminders via Nodemailer (using shop's SMTP app password)
- Task scheduling with node-cron (database-based reminders)
- Swagger API documentation

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create `.env` file and configure:
   - Database credentials
   - JWT secret
   - Default SMTP settings

3. Run database migrations:
```bash
npm run migrate
```

4. Start the application:
```bash
npm run dev
```

## API Documentation

Once the server is running, visit:
- Swagger UI: http://localhost:3000/api-docs

## Database Schema

- **shops**: Shop information with SMTP credentials
- **users**: Shop users for authentication
- **customers**: Customer information per shop
- **debts**: Debt records with status tracking
- **reminders**: Reminder queue management


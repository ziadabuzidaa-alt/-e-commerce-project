# E-commerce REST API (NestJS)

A full-featured E-commerce backend built with **NestJS** and **TypeScript**. It covers authentication, a product catalog, carts and orders, Stripe payments, file uploads to AWS S3, caching with Redis, a GraphQL layer, and real-time chat with Socket.io.

The API has **30 endpoints across 10 modules**.

**Live demo:** http://56.228.113.102:3000

## Features

### Authentication and Authorization 
- JWT access and refresh tokens
- Role-based access control (RBAC)
- Google sign-in
- OTP email verification with rate limiting
- Token revocation using Redis

### Catalog and Orders
- Brands, categories, and products with soft delete, pagination, and search
- Cart and order flows with price snapshots
- Atomic stock updates to avoid overselling under concurrent requests
- Coupon system with per-user usage limits

### Payments (Stripe)
- Stripe Checkout and PaymentIntent
- Webhook signature verification
- Idempotent operations
- Automatic refunds when an order is cancelled

### Cloud and Performance
- File uploads to AWS S3 using pre-signed URLs
- Custom Redis caching interceptor
- Deployed on AWS EC2

### Real-time and APIs
- GraphQL layer
- Live chat with Socket.io

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | NestJS, Node.js, TypeScript |
| Database | MongoDB, Mongoose |
| Cache / Tokens | Redis |
| Payments | Stripe |
| Cloud | AWS (EC2, S3) |
| APIs | REST, GraphQL, Socket.io |

## Modules

The project is organized into 10 modules: [list your modules here, for example auth, user, brand, category, product, cart, order, coupon, payment, chat].

## API Overview

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/[path]` | Sign up | No |
| POST | `/[path]` | Log in | No |
| GET | `/[path]` | List products (pagination, search) | No |
| POST | `/[path]` | Create an order | Yes |
| POST | `/[path]` | Stripe webhook | Stripe signature |

> Replace the rows above with your real routes. A Postman collection is available in [add the link or file path].

## Getting Started

### Prerequisites
- Node.js 18+
- MongoDB
- Redis
- A Stripe account (test mode)
- An AWS account with an S3 bucket

### Installation

```bash
git clone https://github.com/ziadabuzidaa-alt/-e-commerce-project.git
cd -e-commerce-project
npm install
```

### Environment Variables

Create a `.env` file in the project root:

```
PORT=3000
MONGO_URI=[your MongoDB connection string]
REDIS_URL=[your Redis connection string]
JWT_ACCESS_SECRET=[secret]
JWT_REFRESH_SECRET=[secret]
STRIPE_SECRET_KEY=sk_test_xxxxxxxx
STRIPE_WEBHOOK_SECRET=whsec_xxxxxxxx
AWS_ACCESS_KEY_ID=[key]
AWS_SECRET_ACCESS_KEY=[secret]
AWS_REGION=[region]
AWS_BUCKET_NAME=[bucket]
GOOGLE_CLIENT_ID=[client id]
```

> Use the exact variable names from your project. Never commit your `.env` file.

### Run

```bash
# development (watch mode)
npm run start:dev

# production
npm run build
npm run start:prod
```

### Test Stripe webhooks locally

```bash
stripe listen --forward-to localhost:3000/[your-webhook-route]
```

## What I Learned

- Designing for concurrency with atomic updates
- Handling failure paths such as refunds and rollbacks
- Writing code I can explain and debug

## Author

**Ziad Talat Abuzid Mahmoud**
[LinkedIn](https://www.linkedin.com/in/ziad-talat-103934317) | [GitHub](https://github.com/ziadabuzidaa-alt)

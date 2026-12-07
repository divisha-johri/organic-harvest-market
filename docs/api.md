# GreenRoots REST API Reference

Base URL: `http://localhost:5000/api`

All responses follow a consistent JSON envelope:
```json
{
  "success": true,
  "message": "Human-readable status message",
  "data": {}
}
```

## Authentication
- JWTs are accepted via `httpOnly` cookie (`greenroots_token`) or `Authorization: Bearer <token>`.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Health check returning environment & timestamp |
| `POST` | `/api/auth/register` | Public | Register a new `customer` account |
| `POST` | `/api/auth/login` | Public | Authenticate user and set cookie + token |
| `POST` | `/api/auth/logout` | Public | Clear authentication cookie |
| `GET` | `/api/auth/me` | Private | Return current user profile and saved addresses |
| `PUT` | `/api/auth/profile` | Private | Update name and Indian mobile number |
| `POST` | `/api/auth/addresses` | Private | Save a validated Indian delivery address |
| `PUT` | `/api/auth/addresses/:addressId` | Private | Update a saved delivery address |
| `DELETE` | `/api/auth/addresses/:addressId` | Private | Delete a saved delivery address |
| `PATCH` | `/api/auth/addresses/:addressId/default` | Private | Set a saved address as default |

## Farms
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/farms` | Public | List active partner farms with product counts |
| `GET` | `/api/farms/:id` | Public | Get single farm details and its active produce |
| `POST` | `/api/farms` | Admin | Register a new partner farm |
| `PUT` | `/api/farms/:id` | Admin | Update farm details |
| `DELETE` | `/api/farms/:id` | Admin | Delete farm (blocked if products are linked) |

## Products
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/products` | Public | Filter (`search`, `category`, `farm`, `season`, `featured`, `inStock`, `minPrice`, `maxPrice`), sort, and paginate |
| `POST` | `/api/products/validate` | Public | Validate cart product IDs/slugs against live uncached inventory |
| `GET` | `/api/products/:id` | Public | Get single produce item populated with farm details |
| `POST` | `/api/products` | Admin | Create new produce item |
| `PUT` | `/api/products/:id` | Admin | Update produce item |
| `DELETE` | `/api/products/:id` | Admin | Delete produce item |

## Reviews
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/products/:id/reviews` | Public | List paginated reviews (`page`, `limit`) and rating summary for a product |
| `POST` | `/api/products/:id/reviews` | Private | Create a review (`rating`: 1–5, `comment`: max 500 chars; one per user per product) |
| `PUT` | `/api/reviews/:id` | Owner / Admin | Update an existing review and recalculate product rating |
| `DELETE` | `/api/reviews/:id` | Owner / Admin | Delete a review and recalculate product rating |

## Orders
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/orders` | Private | Place Cash on Delivery (`COD`) order with server-side pricing, coupon check, and atomic stock decrement |
| `GET` | `/api/orders/my` | Private | Get logged-in user's order history |
| `GET` | `/api/orders/:id` | Owner / Admin | Get single order details |
| `PATCH` | `/api/orders/:id/cancel` | Owner / Admin | Cancel order while in placed stage and restore stock |
| `GET` | `/api/orders` | Admin | List all orders with revenue & status summary |
| `PATCH` | `/api/orders/:id/status` | Admin | Update fulfillment status and/or `paymentStatus` (`pending`, `paid`, `failed`, `refunded`) |

## Payments (Razorpay Test Mode)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/payments/config` | Public | Returns `{ onlinePaymentEnabled }` without exposing secrets |
| `POST` | `/api/payments/create-order` | Private | Recomputes server total, creates Razorpay order + `awaiting_payment` order (auto-cancelled after 30 min if unpaid) |
| `POST` | `/api/payments/verify` | Private | Verifies HMAC SHA256 signature (`razorpay_order_id\|razorpay_payment_id`), marks order `paid`, and decrements stock |
| `POST` | `/api/payments/webhook` | Public (HMAC) | Verifies `X-Razorpay-Signature` over raw body and updates order on `payment.captured` / `payment.failed` |

## Coupons
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/coupons/validate` | Private | Validate `{ code, cartTotal }` and return server-calculated discount amount |
| `GET` | `/api/coupons/available` | Private | List active, non-expired coupons with per-user eligibility |
| `GET` | `/api/coupons` | Admin | List all coupons (active, disabled, expired) |
| `POST` | `/api/coupons` | Admin | Create a new discount coupon |
| `PUT` | `/api/coupons/:id` | Admin | Update, enable, or disable a coupon |
| `DELETE` | `/api/coupons/:id` | Admin | Delete a coupon |

## Admin Analytics
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/admin/stats` | Admin | Aggregated revenue, order counts by status, customer/product counts, low-stock items (`stock <= 10`), 7-day revenue series, and top 5 selling products |

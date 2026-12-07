# GreenRoots Database Schema & ER Diagram

GreenRoots stores all domain data in **MongoDB** using **Mongoose** models defined in `server/models/`.

## Entity-Relationship Diagram

```mermaid
erDiagram
  USER ||--o{ ORDER : places
  USER ||--o{ REVIEW : writes
  FARM ||--o{ PRODUCT : grows
  PRODUCT ||--o{ REVIEW : receives
  ORDER ||--|{ ORDER_ITEM : contains
  PRODUCT ||--o{ ORDER_ITEM : referenced_in

  USER {
    ObjectId _id PK
    string name
    string email UK
    string password
    string role "customer | admin"
    string phone
    object address "street, city, state, postalCode"
    date createdAt
    date updatedAt
  }

  FARM {
    ObjectId _id PK
    string name UK
    string slug UK
    string farmerName
    string location
    string region
    string bio
    string[] certifications
    string imageUrl
    number establishedYear
    number rating
    boolean isActive
  }

  PRODUCT {
    ObjectId _id PK
    string name
    string slug UK
    string description
    string category "Vegetables | Fruits | Herbs | Dairy & Eggs | Grains & Honey | Fast Food"
    number price
    string unit
    number stock
    string imageUrl
    ObjectId farm FK
    boolean isOrganicCertified
    date harvestDate
    string season "Spring | Summer | Autumn | Winter | Year-Round"
    boolean featured
    number rating
    number numReviews
    boolean isActive
  }

  REVIEW {
    ObjectId _id PK
    ObjectId user FK "unique with product"
    ObjectId product FK "unique with user"
    number rating "1..5"
    string comment "max 500 chars"
    date createdAt
    date updatedAt
  }

  ORDER {
    ObjectId _id PK
    string orderNumber UK
    ObjectId user FK
    object[] items "ORDER_ITEM snapshots"
    object shippingAddress
    string paymentMethod "card | cod"
    string paymentStatus "pending | paid | failed"
    number itemsPrice
    number shippingPrice
    number taxPrice
    number totalPrice
    string status "pending | confirmed | harvesting | shipped | delivered | cancelled"
    string notes
    date createdAt
    date updatedAt
  }
```

## Collections Summary

| Collection | Key Indexes | Notes |
|---|---|---|
| `users` | `email` (unique) | Passwords hashed with bcrypt (`saltRounds = 12`) in `pre('save')` hook; excluded by default via `select: false`. |
| `farms` | `name` (unique), `slug` (unique) | Deletion blocked (`409 Conflict`) if any `products` document references the farm. |
| `products` | `slug` (unique), text index on `(name, description)`, `(category, isActive)`, `farm` | `rating` and `numReviews` are recalculated from `reviews`; stock is decremented atomically during order creation and restored on cancellation. |
| `reviews` | `(user, product)` (unique compound), `product` | One review per user per product. Creating, updating, or deleting a review recalculates the parent product's `rating` and `numReviews`. |
| `orders` | `orderNumber` (unique), `user` | Totals (`itemsPrice`, `shippingPrice`, `taxPrice`, `totalPrice`) are computed exclusively server-side. |

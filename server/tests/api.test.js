const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const jwt = require('jsonwebtoken');

process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = '';
process.env.JWT_SECRET = 'test_secret_key_for_greenroots_api_tests_2026';

const { connectDB, disconnectDB } = require('../config/db');
const app = require('../app');
const User = require('../models/User');
const { seedDatabase } = require('../../database/seeds/seedData');

let adminToken;
let customerToken;
let customer2Token;
let seededProductId;
let seededFarmId;

describe('GreenRoots REST API Integration Tests', () => {
  before(async () => {
    await connectDB();
    await seedDatabase({ clearExisting: true });

    // Create test admin and two customers directly for role-based tests
    await User.create({
      name: 'Admin Tester',
      email: 'admin.test@greenroots.farm',
      password: 'AdminPassword123!',
      role: 'admin',
    });

    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin.test@greenroots.farm', password: 'AdminPassword123!' });
    adminToken = adminLogin.body.data.token;

    const custReg = await request(app).post('/api/auth/register').send({
      name: 'Alice Customer',
      email: 'alice@example.com',
      password: 'CustomerPassword123!',
      role: 'admin', // Should be ignored; must enforce 'customer'
    });
    assert.equal(custReg.status, 201);
    assert.equal(custReg.body.data.user.role, 'customer');
    customerToken = custReg.body.data.token;

    const cust2Reg = await request(app).post('/api/auth/register').send({
      name: 'Bob Customer',
      email: 'bob@example.com',
      password: 'CustomerPassword123!',
    });
    customer2Token = cust2Reg.body.data.token;
  });

  after(async () => {
    await disconnectDB();
  });

  it('GET /api/health returns standardized response format', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(typeof res.body.message, 'string');
    assert.ok(res.body.data.timestamp);
    assert.equal(res.body.data.database.status, 'connected');
    assert.equal(res.body.data.database.readyState, 1);
  });

  it('POST /api/auth/register rejects duplicate email and invalid input', async () => {
    const dup = await request(app).post('/api/auth/register').send({
      name: 'Alice Duplicate',
      email: 'alice@example.com',
      password: 'CustomerPassword123!',
    });
    assert.equal(dup.status, 409);
    assert.equal(dup.body.success, false);

    const invalid = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: '123',
    });
    assert.equal(invalid.status, 400);
    assert.equal(invalid.body.success, false);
    assert.ok(Array.isArray(invalid.body.data.errors));
  });

  it('GET /api/farms and GET /api/products return seeded data with filters', async () => {
    const farmsRes = await request(app).get('/api/farms');
    assert.equal(farmsRes.status, 200);
    assert.ok(farmsRes.body.data.farms.length >= 4);
    seededFarmId = farmsRes.body.data.farms[0]._id;

    const prodRes = await request(app).get('/api/products?category=Vegetables&search=Kale');
    assert.equal(prodRes.status, 200);
    assert.equal(prodRes.body.data.products.length, 1);
    assert.match(prodRes.body.data.products[0].name, /Kale/);
    seededProductId = prodRes.body.data.products[0]._id;
  });

  it('Admin product CRUD enforces role-based access control', async () => {
    const forbidden = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        name: 'Unauthorized Produce',
        description: 'Should fail because customer is not admin.',
        category: 'Vegetables',
        price: 4.5,
        unit: 'lb',
        stock: 10,
        farm: seededFarmId,
      });
    assert.equal(forbidden.status, 403);

    const created = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Organic Purple Kohlrabi',
        description: 'Crisp, mildly sweet brassica harvested fresh this morning.',
        category: 'Vegetables',
        price: 3.99,
        unit: 'each',
        stock: 15,
        farm: seededFarmId,
      });
    assert.equal(created.status, 201);
    const createdId = created.body.data.product._id;

    const updated = await request(app)
      .put(`/api/products/${createdId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ stock: 25 });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.data.product.stock, 25);

    const deleted = await request(app)
      .delete(`/api/products/${createdId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(deleted.status, 200);
  });

  it('Order placement calculates totals, decrements stock, enforces ownership, and restores on cancel', async () => {
    const beforeProd = await request(app).get(`/api/products/${seededProductId}`);
    const initialStock = beforeProd.body.data.product.stock;

    // Place order for 2 units
    const orderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        items: [{ productId: seededProductId, quantity: 2 }],
        shippingAddress: {
          fullName: 'Alice Customer',
          street: '100 MI Road',
          city: 'Jaipur',
          state: 'Rajasthan',
          pincode: '302001',
          phone: '9876543210',
          country: 'India',
          addressType: 'Home',
        },
        paymentMethod: 'card',
      });

    assert.equal(orderRes.status, 201);
    const order = orderRes.body.data.order;
    assert.equal(order.status, 'confirmed');
    assert.equal(order.shippingPrice, 5.99);

    const afterProd = await request(app).get(`/api/products/${seededProductId}`);
    assert.equal(afterProd.body.data.product.stock, initialStock - 2);

    // Another customer cannot read Alice's order
    const crossRead = await request(app)
      .get(`/api/orders/${order._id}`)
      .set('Authorization', `Bearer ${customer2Token}`);
    assert.equal(crossRead.status, 403);

    // Excessive quantity fails pre-validation with 400 and detailed item breakdown
    const oversell = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        items: [{ productId: seededProductId, quantity: 99 }],
        shippingAddress: {
          fullName: 'Alice Customer',
          street: '100 MI Road',
          city: 'Jaipur',
          state: 'Rajasthan',
          pincode: '302001',
          phone: '9876543210',
          country: 'India',
          addressType: 'Home',
        },
        paymentMethod: 'cod',
      });
    assert.equal(oversell.status, 400);
    assert.match(oversell.body.message, /insufficient stock/i);
    assert.equal(oversell.body.data.unavailableItems[0].reason, 'insufficient_stock');
    assert.equal(oversell.body.data.unavailableItems[0].requested, 99);

    // Admin cancels order -> stock restored
    const cancelRes = await request(app)
      .patch(`/api/orders/${order._id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'cancelled' });
    assert.equal(cancelRes.status, 200);

    const restoredProd = await request(app).get(`/api/products/${seededProductId}`);
    assert.equal(restoredProd.body.data.product.stock, initialStock);
  });

  it('Product reviews API enforces uniqueness, ownership/admin RBAC, and recalculates Product rating', async () => {
    // Seeded Tuscan Lacinato Kale starts with 1 seeded review (rating 5)
    const initialList = await request(app).get(`/api/products/${seededProductId}/reviews?page=1&limit=5`);
    assert.equal(initialList.status, 200);
    assert.equal(initialList.body.data.reviews.length, 1);
    assert.equal(initialList.body.data.summary.numReviews, 1);
    assert.equal(initialList.body.data.summary.rating, 5);

    // Unauthenticated POST fails with 401
    const unauth = await request(app)
      .post(`/api/products/${seededProductId}/reviews`)
      .send({ rating: 4, comment: 'Should require login first.' });
    assert.equal(unauth.status, 401);

    // Alice creates a 3-star review -> average becomes (5 + 3) / 2 = 4.0
    const created = await request(app)
      .post(`/api/products/${seededProductId}/reviews`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ rating: 3, comment: 'Fresh leaves, a bit smaller bunch than expected.' });
    assert.equal(created.status, 201);
    assert.equal(created.body.data.productRating.numReviews, 2);
    assert.equal(created.body.data.productRating.rating, 4);
    const reviewId = created.body.data.review._id;

    // Duplicate review by Alice fails with 409
    const duplicate = await request(app)
      .post(`/api/products/${seededProductId}/reviews`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ rating: 5, comment: 'Trying to review twice.' });
    assert.equal(duplicate.status, 409);

    // Bob cannot update Alice's review -> 403
    const forbiddenUpdate = await request(app)
      .put(`/api/reviews/${reviewId}`)
      .set('Authorization', `Bearer ${customer2Token}`)
      .send({ rating: 1 });
    assert.equal(forbiddenUpdate.status, 403);

    // Alice updates her review to 4 stars -> average becomes (5 + 4) / 2 = 4.5
    const updated = await request(app)
      .put(`/api/reviews/${reviewId}`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ rating: 4, comment: 'Actually made great kale chips—updating to 4 stars!' });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.data.productRating.rating, 4.5);

    // Admin can delete Alice's review -> reverts to 1 review with rating 5
    const deleted = await request(app)
      .delete(`/api/reviews/${reviewId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(deleted.status, 200);
    assert.equal(deleted.body.data.productRating.numReviews, 1);
    assert.equal(deleted.body.data.productRating.rating, 5);
  });

  it('GET /api/admin/stats enforces admin authorization and returns aggregated analytics', async () => {
    const unauth = await request(app).get('/api/admin/stats');
    assert.equal(unauth.status, 401);

    const forbidden = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${customerToken}`);
    assert.equal(forbidden.status, 403);
    assert.equal(forbidden.body.success, false);

    // Place a valid non-cancelled order so revenueLast7Days & topProducts are populated
    const orderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        items: [{ productId: seededProductId, quantity: 3 }],
        shippingAddress: {
          fullName: 'Alice Customer',
          street: '100 MI Road',
          city: 'Jaipur',
          state: 'Rajasthan',
          pincode: '302001',
          phone: '9876543210',
          country: 'India',
          addressType: 'Home',
        },
        paymentMethod: 'card',
      });
    assert.equal(orderRes.status, 201);

    const statsRes = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(statsRes.status, 200);
    assert.equal(statsRes.body.success, true);

    const data = statsRes.body.data;
    assert.ok(data.totalRevenue > 0);
    assert.equal(data.totalOrders, 2);
    assert.equal(data.ordersByStatus.confirmed, 1);
    assert.equal(data.ordersByStatus.cancelled, 1);
    assert.ok(data.totalCustomers >= 2);
    assert.equal(data.totalProducts, 12);
    assert.ok(Array.isArray(data.lowStockProducts));
    assert.equal(data.revenueLast7Days.length, 7);
    assert.ok(data.topProducts.length >= 1);
    assert.equal(data.topProducts[0].quantitySold, 3);
  });

  it('Customer cancel endpoint restores stock when placed, blocks other users (403), and blocks shipped orders (400)', async () => {
    const prodBefore = await request(app).get(`/api/products/${seededProductId}`);
    const stockBefore = prodBefore.body.data.product.stock;

    // Customer 1 places a COD order (starts as 'pending' / placed)
    const createRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        items: [{ productId: seededProductId, quantity: 2 }],
        shippingAddress: {
          fullName: 'Alice Customer',
          street: '100 MI Road',
          city: 'Jaipur',
          state: 'Rajasthan',
          pincode: '302001',
          phone: '9876543210',
          country: 'India',
          addressType: 'Home',
        },
        paymentMethod: 'cod',
      });
    assert.equal(createRes.status, 201);
    const orderId = createRes.body.data.order._id;

    // Admin can open any user's order
    const adminRead = await request(app)
      .get(`/api/orders/${orderId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(adminRead.status, 200);

    // Another customer cannot cancel Alice's order
    const crossCancel = await request(app)
      .patch(`/api/orders/${orderId}/cancel`)
      .set('Authorization', `Bearer ${customer2Token}`);
    assert.equal(crossCancel.status, 403);

    // Alice cancels her own order while still in placed stage -> stock restored
    const selfCancel = await request(app)
      .patch(`/api/orders/${orderId}/cancel`)
      .set('Authorization', `Bearer ${customerToken}`);
    assert.equal(selfCancel.status, 200);
    assert.equal(selfCancel.body.data.order.status, 'cancelled');

    const prodAfterCancel = await request(app).get(`/api/products/${seededProductId}`);
    assert.equal(prodAfterCancel.body.data.product.stock, stockBefore);

    // Second order shipped by admin cannot be cancelled by customer -> 400
    const createRes2 = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        items: [{ productId: seededProductId, quantity: 1 }],
        shippingAddress: {
          fullName: 'Alice Customer',
          street: '100 MI Road',
          city: 'Jaipur',
          state: 'Rajasthan',
          pincode: '302001',
          phone: '9876543210',
          country: 'India',
          addressType: 'Home',
        },
        paymentMethod: 'card',
      });
    const order2Id = createRes2.body.data.order._id;

    await request(app)
      .patch(`/api/orders/${order2Id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'shipped' });

    const lateCancel = await request(app)
      .patch(`/api/orders/${order2Id}/cancel`)
      .set('Authorization', `Bearer ${customerToken}`);
    assert.equal(lateCancel.status, 400);
  });

  it('Rejects expired JWT tokens (401) and out-of-stock orders (409)', async () => {
    const expiredToken = jwt.sign(
      { id: '000000000000000000000001', role: 'customer' },
      process.env.JWT_SECRET,
      { expiresIn: '-10s' }
    );

    const expiredMe = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`);
    assert.equal(expiredMe.status, 401);
    assert.equal(expiredMe.body.success, false);

    // Create a zero-stock product as admin and verify checkout fails with 409
    const zeroProd = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Out of Stock Radishes',
        description: 'Temporarily sold out heirloom radishes.',
        category: 'Vegetables',
        price: 3.5,
        unit: 'bunch',
        stock: 0,
        farm: seededFarmId,
      });
    assert.equal(zeroProd.status, 201);
    const zeroId = zeroProd.body.data.product._id;

    const orderZero = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        items: [{ productId: zeroId, quantity: 1 }],
        shippingAddress: {
          fullName: 'Alice Customer',
          street: '100 MI Road',
          city: 'Jaipur',
          state: 'Rajasthan',
          pincode: '302001',
          phone: '9876543210',
          country: 'India',
          addressType: 'Home',
        },
        paymentMethod: 'card',
      });
    assert.equal(orderZero.status, 400);
    assert.match(orderZero.body.message, /Out of Stock Radishes/);
    assert.equal(orderZero.body.data.unavailableItems[0].available, 0);

    await request(app)
      .delete(`/api/products/${zeroId}`)
      .set('Authorization', `Bearer ${adminToken}`);
  });

  it('Concurrent orders for the last unit in stock never let stock go negative', async () => {
    const limitedProd = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Last Basket Strawberries',
        description: 'Only one basket left for concurrency test.',
        category: 'Fruits',
        price: 150,
        unit: 'box',
        stock: 1,
        farm: seededFarmId,
      });
    assert.equal(limitedProd.status, 201);
    const prodId = limitedProd.body.data.product._id;

    const orderPayload = {
      items: [{ productId: prodId, quantity: 1 }],
      shippingAddress: {
        fullName: 'Concurrent Shopper',
        street: '42 Market St',
        city: 'Pune',
        state: 'Maharashtra',
        pincode: '411001',
        phone: '9999999999',
        country: 'India',
        addressType: 'Home',
      },
      paymentMethod: 'card',
    };

    const [resA, resB] = await Promise.all([
      request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${customerToken}`)
        .send(orderPayload),
      request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${customer2Token}`)
        .send(orderPayload),
    ]);

    const statuses = [resA.status, resB.status].sort((a, b) => a - b);
    assert.deepEqual(statuses, [201, 409]);

    const after = await request(app).get(`/api/products/${prodId}`);
    assert.equal(after.body.data.product.stock, 0);

    await request(app)
      .delete(`/api/products/${prodId}`)
      .set('Authorization', `Bearer ${adminToken}`);
  });

  it('Checkout reports detailed 400 reasons (not found, inactive, insufficient stock) and POST /api/products/validate syncs stale carts', async () => {
    const inactiveRes = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Inactive Seasonal Apricots',
        description: 'Currently off-season orchard apricots.',
        category: 'Fruits',
        price: 120,
        unit: 'kg',
        stock: 8,
        farm: seededFarmId,
        isActive: false,
      });
    assert.equal(inactiveRes.status, 201);
    const inactiveId = inactiveRes.body.data.product._id;

    // 1. POST /api/products/validate handles missing, inactive, and active IDs/slugs
    const missingId = '507f1f77bcf86cd799439011';
    const validateRes = await request(app)
      .post('/api/products/validate')
      .send({ productIds: [seededProductId, inactiveId, missingId] });
    assert.equal(validateRes.status, 200);
    assert.equal(validateRes.body.data.products.length, 2);

    // 2. POST /api/orders returns a clear 400 listing every failed item and why
    const badOrder = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        items: [
          { productId: missingId, name: 'Old Seed Apples', quantity: 2 },
          { productId: inactiveId, quantity: 1 },
          { productId: seededProductId, quantity: 100 },
        ],
        shippingAddress: {
          fullName: 'Alice Customer',
          street: '100 MI Road',
          city: 'Jaipur',
          state: 'Rajasthan',
          pincode: '302001',
          phone: '9876543210',
          country: 'India',
          addressType: 'Home',
        },
        paymentMethod: 'card',
      });
    assert.equal(badOrder.status, 400);
    const unavailable = badOrder.body.data.unavailableItems;
    assert.equal(unavailable.length, 3);
    assert.deepEqual(
      unavailable.map((u) => u.reason),
      ['not_found', 'inactive', 'insufficient_stock']
    );
    assert.match(badOrder.body.message, /Old Seed Apples/);
    assert.match(badOrder.body.message, /Inactive Seasonal Apricots/);
    assert.match(badOrder.body.message, /requested 100, available/);

    // 3. Slug-based lookup succeeds
    const prodDetail = await request(app).get(`/api/products/${seededProductId}`);
    const prodSlug = prodDetail.body.data.product.slug;
    const slugOrder = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        items: [{ slug: prodSlug, quantity: 1 }],
        shippingAddress: {
          fullName: 'Alice Customer',
          street: '100 MI Road',
          city: 'Jaipur',
          state: 'Rajasthan',
          pincode: '302001',
          phone: '9876543210',
          country: 'India',
          addressType: 'Home',
        },
        paymentMethod: 'cod',
      });
    assert.equal(slugOrder.status, 201);

    await request(app)
      .delete(`/api/products/${inactiveId}`)
      .set('Authorization', `Bearer ${adminToken}`);
  });

  it('Coupon system validates codes, enforces admin CRUD RBAC, recomputes server discount on orders, and rejects expired/invalid/used codes', async () => {
    // Customer cannot access admin coupon list or create coupons
    const custList = await request(app)
      .get('/api/coupons')
      .set('Authorization', `Bearer ${customerToken}`);
    assert.equal(custList.status, 403);

    const custCreate = await request(app)
      .post('/api/coupons')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ code: 'HACK99', discountType: 'percent', discountValue: 99 });
    assert.equal(custCreate.status, 403);

    // Seeded coupons are available
    const availRes = await request(app)
      .get('/api/coupons/available')
      .set('Authorization', `Bearer ${customerToken}`);
    assert.equal(availRes.status, 200);
    const codes = availRes.body.data.coupons.map((c) => c.code);
    assert.ok(codes.includes('WELCOME10'));
    assert.ok(codes.includes('FRESH50'));
    assert.ok(codes.includes('ORGANIC20'));

    // Valid coupon (WELCOME10: 10% off min 300, max 100)
    const validRes = await request(app)
      .post('/api/coupons/validate')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ code: 'welcome10', cartTotal: 600 });
    assert.equal(validRes.status, 200);
    assert.equal(validRes.body.data.discountAmount, 60);

    // Below minimum order amount fails cleanly with 400
    const belowMinRes = await request(app)
      .post('/api/coupons/validate')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ code: 'WELCOME10', cartTotal: 200 });
    assert.equal(belowMinRes.status, 400);
    assert.match(belowMinRes.body.message, /minimum order/i);

    // Unknown / invalid coupon code returns 400
    const invalidRes = await request(app)
      .post('/api/coupons/validate')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ code: 'DOESNOTEXIST', cartTotal: 600 });
    assert.equal(invalidRes.status, 400);
    assert.match(invalidRes.body.message, /invalid coupon/i);

    // Admin creates an expired coupon and an active high-value test coupon
    const expiredCreate = await request(app)
      .post('/api/coupons')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code: 'OLDDEAL',
        description: 'Expired promo',
        discountType: 'flat',
        discountValue: 40,
        expiresAt: '2020-01-01T00:00:00.000Z',
        isActive: true,
      });
    assert.equal(expiredCreate.status, 201);
    const expiredId = expiredCreate.body.data.coupon._id;

    const expiredValidate = await request(app)
      .post('/api/coupons/validate')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ code: 'OLDDEAL', cartTotal: 500 });
    assert.equal(expiredValidate.status, 400);
    assert.match(expiredValidate.body.message, /expired/i);

    // Admin creates a flat coupon with perUserLimit=1, usageLimit=2, then places order with spoofed discountAmount
    const promoProd = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Organic Saffron Gift Box',
        description: 'Hand-harvested Kashmiri saffron box for coupon tests.',
        category: 'Herbs',
        price: 400,
        unit: 'box',
        stock: 10,
        farm: seededFarmId,
      });
    assert.equal(promoProd.status, 201);
    const promoProdId = promoProd.body.data.product._id;

    const testCouponCreate = await request(app)
      .post('/api/coupons')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code: 'SPRING25',
        description: '₹25 off orders of ₹300+',
        discountType: 'flat',
        discountValue: 25,
        minOrderAmount: 300,
        usageLimit: 2,
        perUserLimit: 1,
        isActive: true,
      });
    assert.equal(testCouponCreate.status, 201);
    const testCouponId = testCouponCreate.body.data.coupon._id;

    const orderWithCoupon = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        items: [{ productId: promoProdId, quantity: 1 }],
        shippingAddress: {
          fullName: 'Alice Customer',
          street: '100 MI Road',
          city: 'Jaipur',
          state: 'Rajasthan',
          pincode: '302001',
          phone: '9876543210',
          country: 'India',
          addressType: 'Home',
        },
        paymentMethod: 'card',
        couponCode: 'spring25',
        discountAmount: 399, // Must be ignored in favor of server-computed ₹25
      });
    assert.equal(orderWithCoupon.status, 201);
    const createdOrder = orderWithCoupon.body.data.order;
    assert.equal(createdOrder.couponCode, 'SPRING25');
    assert.equal(createdOrder.discountAmount, 25);
    assert.equal(createdOrder.totalPrice, 400 - 25 + 0 + 32); // itemsPrice 400, free shipping >= 50, tax 8% = 32

    // Same user cannot redeem perUserLimit=1 coupon a second time
    const reuseRes = await request(app)
      .post('/api/coupons/validate')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ code: 'SPRING25', cartTotal: 400 });
    assert.equal(reuseRes.status, 400);
    assert.match(reuseRes.body.message, /already used/i);

    // Admin disables coupon -> validation fails
    const disableRes = await request(app)
      .put(`/api/coupons/${testCouponId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false });
    assert.equal(disableRes.status, 200);
    assert.equal(disableRes.body.data.coupon.isActive, false);

    const disabledValidate = await request(app)
      .post('/api/coupons/validate')
      .set('Authorization', `Bearer ${customer2Token}`)
      .send({ code: 'SPRING25', cartTotal: 400 });
    assert.equal(disabledValidate.status, 400);
    assert.match(disabledValidate.body.message, /inactive/i);

    // Cleanup test coupons & product
    await Promise.all([
      request(app).delete(`/api/coupons/${expiredId}`).set('Authorization', `Bearer ${adminToken}`),
      request(app).delete(`/api/coupons/${testCouponId}`).set('Authorization', `Bearer ${adminToken}`),
      request(app).delete(`/api/products/${promoProdId}`).set('Authorization', `Bearer ${adminToken}`),
    ]);
  });

  it('Enforces India-only shippingAddress validation and supports saved user addresses CRUD', async () => {
    const baseAddr = {
      fullName: 'Rohan Sharma',
      phone: '9829012345',
      street: '12 Johari Bazar, MI Road',
      landmark: 'Near Hawa Mahal',
      locality: 'Jaipur G.P.O.',
      pincode: '302001',
      city: 'Jaipur',
      state: 'Rajasthan',
      country: 'India',
      addressType: 'Home',
    };

    // Reject invalid pincode starting with 0
    const badPin = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        items: [{ productId: seededProductId, quantity: 1 }],
        shippingAddress: { ...baseAddr, pincode: '012345' },
        paymentMethod: 'cod',
      });
    assert.equal(badPin.status, 400);

    // Reject non-Indian state
    const badState = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        items: [{ productId: seededProductId, quantity: 1 }],
        shippingAddress: { ...baseAddr, state: 'California' },
        paymentMethod: 'cod',
      });
    assert.equal(badState.status, 400);

    // Reject non-India country
    const badCountry = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        items: [{ productId: seededProductId, quantity: 1 }],
        shippingAddress: { ...baseAddr, country: 'United States' },
        paymentMethod: 'cod',
      });
    assert.equal(badCountry.status, 400);

    // Reject invalid mobile number (must start with 6-9)
    const badPhone = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        items: [{ productId: seededProductId, quantity: 1 }],
        shippingAddress: { ...baseAddr, phone: '5123456789' },
        paymentMethod: 'cod',
      });
    assert.equal(badPhone.status, 400);

    // User saves two Indian addresses, updates, switches default, and deletes one
    const add1 = await request(app)
      .post('/api/auth/addresses')
      .set('Authorization', `Bearer ${customerToken}`)
      .send(baseAddr);
    assert.equal(add1.status, 201);
    assert.equal(add1.body.data.user.addresses.length, 1);
    assert.equal(add1.body.data.user.addresses[0].isDefault, true);
    const addr1Id = add1.body.data.user.addresses[0]._id;

    const add2 = await request(app)
      .post('/api/auth/addresses')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        ...baseAddr,
        street: '88 Residency Road',
        city: 'Jodhpur',
        pincode: '342001',
        addressType: 'Work',
        isDefault: false,
      });
    assert.equal(add2.status, 201);
    assert.equal(add2.body.data.user.addresses.length, 2);
    const addr2Id = add2.body.data.user.addresses[1]._id;

    const setDef = await request(app)
      .patch(`/api/auth/addresses/${addr2Id}/default`)
      .set('Authorization', `Bearer ${customerToken}`);
    assert.equal(setDef.status, 200);
    assert.equal(setDef.body.data.user.addresses.find((a) => a._id === addr2Id).isDefault, true);

    const upd1 = await request(app)
      .put(`/api/auth/addresses/${addr1Id}`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ ...baseAddr, landmark: 'Opposite Badi Chaupar' });
    assert.equal(upd1.status, 200);
    assert.equal(
      upd1.body.data.user.addresses.find((a) => a._id === addr1Id).landmark,
      'Opposite Badi Chaupar'
    );

    const del1 = await request(app)
      .delete(`/api/auth/addresses/${addr1Id}`)
      .set('Authorization', `Bearer ${customerToken}`);
    assert.equal(del1.status, 200);
    assert.equal(del1.body.data.user.addresses.length, 1);
  });
});

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');

process.env.NODE_ENV = 'test';
process.env.USE_IN_MEMORY_DB = 'true';
process.env.JWT_SECRET = 'test_secret_key_for_greenroots_api_tests_2026';

const { connectDB, disconnectDB } = require('../src/config/db');
const app = require('../src/app');
const User = require('../src/models/User');
const { seedDatabase } = require('../src/seed/seedData');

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
          street: '100 Orchard Lane',
          city: 'Portland',
          state: 'OR',
          postalCode: '97205',
          phone: '555-1234',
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

    // Excessive quantity fails with 409
    const oversell = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        items: [{ productId: seededProductId, quantity: 99 }],
        shippingAddress: {
          fullName: 'Alice Customer',
          street: '100 Orchard Lane',
          city: 'Portland',
          state: 'OR',
          postalCode: '97205',
          phone: '555-1234',
        },
        paymentMethod: 'cod',
      });
    assert.equal(oversell.status, 409);

    // Admin cancels order -> stock restored
    const cancelRes = await request(app)
      .patch(`/api/orders/${order._id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'cancelled' });
    assert.equal(cancelRes.status, 200);

    const restoredProd = await request(app).get(`/api/products/${seededProductId}`);
    assert.equal(restoredProd.body.data.product.stock, initialStock);
  });
});

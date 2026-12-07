const crypto = require('crypto');
const User = require('../../server/models/User');
const Farm = require('../../server/models/Farm');
const Product = require('../../server/models/Product');
const Review = require('../../server/models/Review');
const Coupon = require('../../server/models/Coupon');
const { recalculateProductRating } = require('../../server/controllers/reviewController');
const { slugify } = require('../../server/utils/slugify');
const sampleData = require('./sampleData.json');

/**
 * Seeds farms, products, sample reviews from sampleData.json, and optional dev users from env vars.
 * Recalculates every product's rating and numReviews from the Review collection for consistency.
 * @param {{ clearExisting?: boolean }} options
 */
async function seedDatabase({ clearExisting = false } = {}) {
  if (clearExisting) {
    await Promise.all([
      Review.deleteMany({}),
      Product.deleteMany({}),
      Farm.deleteMany({}),
      User.deleteMany({}),
      Coupon.deleteMany({}),
    ]);
  }

  const farmDocs = await Promise.all(
    sampleData.farms.map((farm) =>
      Farm.findOneAndUpdate(
        { slug: slugify(farm.name) },
        { ...farm, slug: slugify(farm.name) },
        { upsert: true, new: true }
      )
    )
  );

  const farmByName = new Map(farmDocs.map((f) => [f.name, f._id]));

  const productsToSeed = sampleData.products.map(({ farmName, harvestDaysAgo = 0, ...rest }) => ({
    ...rest,
    farm: farmByName.get(farmName),
    harvestDate: new Date(Date.now() - harvestDaysAgo * 24 * 60 * 60 * 1000),
  }));

  const productDocs = await Promise.all(
    productsToSeed.map((prod) =>
      Product.findOneAndUpdate(
        { slug: slugify(prod.name) },
        { ...prod, slug: slugify(prod.name) },
        { upsert: true, new: true }
      )
    )
  );
  const productByName = new Map(productDocs.map((p) => [p.name, p._id]));

  // Seed sample reviews and ensure each product's rating/numReviews matches Review documents
  const reviewerIdsByEmail = new Map();
  const sampleReviews = sampleData.reviews || [];

  for (const rev of sampleReviews) {
    const email = rev.reviewerEmail.toLowerCase();
    let userId = reviewerIdsByEmail.get(email);

    if (!userId) {
      let reviewer = await User.findOne({ email });
      if (!reviewer) {
        reviewer = await User.create({
          name: rev.reviewerName,
          email,
          password: crypto.randomBytes(16).toString('hex'),
          role: 'customer',
        });
      }
      userId = reviewer._id;
      reviewerIdsByEmail.set(email, userId);
    }

    const productId = productByName.get(rev.productName);
    if (!productId) continue;

    await Review.findOneAndUpdate(
      { user: userId, product: productId },
      { user: userId, product: productId, rating: rev.rating, comment: rev.comment },
      { upsert: true, new: true }
    );
  }

  await Promise.all(productDocs.map((p) => recalculateProductRating(p._id)));

  const sampleCoupons = sampleData.coupons || [];
  const couponDocs = await Promise.all(
    sampleCoupons.map(({ expiresInDays = 180, ...rest }) => {
      const expiresAt = expiresInDays
        ? new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000)
        : null;
      return Coupon.findOneAndUpdate(
        { code: rest.code.toUpperCase() },
        { ...rest, code: rest.code.toUpperCase(), expiresAt },
        { upsert: true, new: true }
      );
    })
  );

  // Create seeded dev users only when explicitly configured in environment variables
  const adminEmail = process.env.SEED_ADMIN_EMAIL;
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (adminEmail && adminPassword) {
    const existingAdmin = await User.findOne({ email: adminEmail.toLowerCase() });
    if (!existingAdmin) {
      await User.create({
        name: 'Elena Vance (Admin)',
        email: adminEmail,
        password: adminPassword,
        role: 'admin',
        phone: '9829010101',
        address: {
          street: '420 Willow Creek Farm Rd',
          city: 'Jaipur',
          state: 'Rajasthan',
          postalCode: '302001',
        },
        addresses: [
          {
            fullName: 'Elena Vance (Admin)',
            phone: '9829010101',
            street: '420 Willow Creek Farm Rd, Civil Lines',
            landmark: 'Near Central Park',
            locality: 'Jaipur G.P.O.',
            pincode: '302001',
            city: 'Jaipur',
            state: 'Rajasthan',
            country: 'India',
            addressType: 'Work',
            isDefault: true,
          },
        ],
      });
    }
  }

  const customerEmail = process.env.SEED_CUSTOMER_EMAIL;
  const customerPassword = process.env.SEED_CUSTOMER_PASSWORD;
  if (customerEmail && customerPassword) {
    const existingCustomer = await User.findOne({ email: customerEmail.toLowerCase() });
    if (!existingCustomer) {
      await User.create({
        name: 'Clara Bennett',
        email: customerEmail,
        password: customerPassword,
        role: 'customer',
        phone: '9876543210',
        address: {
          street: '24 Johari Bazar, MI Road',
          city: 'Jaipur',
          state: 'Rajasthan',
          postalCode: '302001',
        },
        addresses: [
          {
            fullName: 'Clara Bennett',
            phone: '9876543210',
            street: '24 Johari Bazar, MI Road',
            landmark: 'Near Hawa Mahal',
            locality: 'Jaipur G.P.O.',
            pincode: '302001',
            city: 'Jaipur',
            state: 'Rajasthan',
            country: 'India',
            addressType: 'Home',
            isDefault: true,
          },
        ],
      });
    }
  }

  console.log(
    `[Seed] Seeded ${farmDocs.length} farms, ${productDocs.length} organic products, ${sampleReviews.length} reviews, and ${couponDocs.length} coupons.`
  );
}

/**
 * Populates sample data only when the database has zero products.
 */
async function seedIfEmpty() {
  const count = await Product.countDocuments();
  if (count === 0) {
    await seedDatabase();
  }
}

module.exports = { seedDatabase, seedIfEmpty };

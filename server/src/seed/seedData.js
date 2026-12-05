const User = require('../models/User');
const Farm = require('../models/Farm');
const Product = require('../models/Product');
const { slugify } = require('../utils/slugify');

const SAMPLE_FARMS = [
  {
    name: 'Willow Creek Organics',
    farmerName: 'Elena Vance',
    location: 'Sonoma Valley, CA',
    region: 'Northern California',
    bio: 'Third-generation family farm practicing regenerative no-till agriculture, cover cropping, and heirloom seed preservation across 45 sun-drenched acres.',
    certifications: ['USDA Organic', 'Regenerative Organic Certified'],
    imageUrl: 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=900&q=80',
    establishedYear: 2008,
    rating: 4.9,
  },
  {
    name: 'Sunridge Orchard & Apiary',
    farmerName: 'Marcus Holloway',
    location: 'Hood River, OR',
    region: 'Pacific Northwest',
    bio: 'Nestled below Mount Hood, our orchard pairs biodynamic tree-fruit cultivation with wildflower honeybee sanctuaries free of synthetic sprays.',
    certifications: ['USDA Organic', 'Bee Friendly Farming'],
    imageUrl: 'https://images.unsplash.com/photo-1464226184884-fa280b87c399?auto=format&fit=crop&w=900&q=80',
    establishedYear: 2012,
    rating: 4.8,
  },
  {
    name: 'Meadowbrook Pasture Co-op',
    farmerName: 'Hannah & Eli Brooks',
    location: 'Lancaster County, PA',
    region: 'Mid-Atlantic',
    bio: 'Rotational grass-fed dairy, pasture-raised heritage hens, and mineral-rich market greens harvested before sunrise for peak freshness.',
    certifications: ['USDA Organic', 'Certified Humane', 'Pasture Raised'],
    imageUrl: 'https://images.unsplash.com/photo-1500595046743-cd271d694d30?auto=format&fit=crop&w=900&q=80',
    establishedYear: 2016,
    rating: 4.9,
  },
  {
    name: 'Terracotta Ridge Herb Farm',
    farmerName: 'Sofia Delgado',
    location: 'Ojai, CA',
    region: 'Central Coast',
    bio: 'Small-batch culinary herbs, edible blossoms, and sun-ripened citrus irrigated with rainwater capture and compost tea.',
    certifications: ['USDA Organic', 'California Certified Organic'],
    imageUrl: 'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=900&q=80',
    establishedYear: 2019,
    rating: 4.7,
  },
];

function buildSampleProducts(farmByName) {
  const daysAgo = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  return [
    {
      name: 'Heirloom Cherokee Purple Tomatoes',
      description: 'Vine-ripened, deep crimson heirloom tomatoes bursting with sweet-savory umami flavor. Hand-picked at peak maturity.',
      category: 'Vegetables',
      price: 5.49,
      unit: 'lb',
      stock: 42,
      imageUrl: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=900&q=80',
      farm: farmByName.get('Willow Creek Organics'),
      season: 'Summer',
      featured: true,
      harvestDate: daysAgo(1),
      rating: 4.9,
      numReviews: 38,
    },
    {
      name: 'Tuscan Lacinato Kale',
      description: 'Crisp, dark blue-green dinosaur kale leaves harvested in cool morning mist for tender salads, sautés, and green juices.',
      category: 'Vegetables',
      price: 3.75,
      unit: 'bunch',
      stock: 60,
      imageUrl: 'https://images.unsplash.com/photo-1524179091875-bf99a9a6af57?auto=format&fit=crop&w=900&q=80',
      farm: farmByName.get('Willow Creek Organics'),
      season: 'Year-Round',
      featured: true,
      harvestDate: daysAgo(0),
      rating: 4.8,
      numReviews: 24,
    },
    {
      name: 'Rainbow Heirloom Carrots',
      description: 'Sweet purple, gold, and Nantes carrots pulled fresh from sandy loam soil with feathery tops intact.',
      category: 'Vegetables',
      price: 4.25,
      unit: 'bunch',
      stock: 35,
      imageUrl: 'https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?auto=format&fit=crop&w=900&q=80',
      farm: farmByName.get('Willow Creek Organics'),
      season: 'Autumn',
      featured: false,
      harvestDate: daysAgo(1),
      rating: 4.7,
      numReviews: 19,
    },
    {
      name: 'Honeycrisp Orchard Apples',
      description: 'Crunchy, balanced sweet-tart apples grown in glacial mineral soil with zero synthetic waxes or fungicides.',
      category: 'Fruits',
      price: 4.99,
      unit: 'lb',
      stock: 75,
      imageUrl: 'https://images.unsplash.com/photo-1567306226416-28f0efdc88ce?auto=format&fit=crop&w=900&q=80',
      farm: farmByName.get('Sunridge Orchard & Apiary'),
      season: 'Autumn',
      featured: true,
      harvestDate: daysAgo(2),
      rating: 4.9,
      numReviews: 51,
    },
    {
      name: 'Sun-Ripened Albion Strawberries',
      description: 'Fragrant ruby strawberries picked at full color for natural sweetness—never shipped green.',
      category: 'Fruits',
      price: 6.5,
      unit: 'pint',
      stock: 28,
      imageUrl: 'https://images.unsplash.com/photo-1464965911861-746a04b4bca6?auto=format&fit=crop&w=900&q=80',
      farm: farmByName.get('Sunridge Orchard & Apiary'),
      season: 'Spring',
      featured: true,
      harvestDate: daysAgo(0),
      rating: 4.9,
      numReviews: 44,
    },
    {
      name: 'Meyer Lemons',
      description: 'Thin-skinned, floral, and delightfully sweet-tart lemons ideal for dressings, baking, and morning tonics.',
      category: 'Fruits',
      price: 4.5,
      unit: 'lb',
      stock: 50,
      imageUrl: 'https://images.unsplash.com/photo-1590502593747-42a996133562?auto=format&fit=crop&w=900&q=80',
      farm: farmByName.get('Terracotta Ridge Herb Farm'),
      season: 'Winter',
      featured: false,
      harvestDate: daysAgo(2),
      rating: 4.8,
      numReviews: 16,
    },
    {
      name: 'Genovese Sweet Basil',
      description: 'Lush, aromatic Genovese basil bundles cut fresh with stems for vibrant pesto, caprese, and wood-fired pizza.',
      category: 'Herbs',
      price: 3.25,
      unit: 'bunch',
      stock: 48,
      imageUrl: 'https://images.unsplash.com/photo-1618375569909-3c8616cf7733?auto=format&fit=crop&w=900&q=80',
      farm: farmByName.get('Terracotta Ridge Herb Farm'),
      season: 'Summer',
      featured: false,
      harvestDate: daysAgo(0),
      rating: 4.8,
      numReviews: 21,
    },
    {
      name: 'Rosemary & Thyme Culinary Bundle',
      description: 'Fragrant woody sprigs of organic rosemary and lemon thyme tied in twine for roasting vegetables and stews.',
      category: 'Herbs',
      price: 3.99,
      unit: 'bundle',
      stock: 32,
      imageUrl: 'https://images.unsplash.com/photo-1515586000433-45406d8e6662?auto=format&fit=crop&w=900&q=80',
      farm: farmByName.get('Terracotta Ridge Herb Farm'),
      season: 'Year-Round',
      featured: false,
      harvestDate: daysAgo(1),
      rating: 4.7,
      numReviews: 14,
    },
    {
      name: 'Pasture-Raised Heritage Eggs',
      description: 'Rich amber-yolk eggs from hens foraging freely on organic clover pastures and heirloom grain.',
      category: 'Dairy & Eggs',
      price: 7.25,
      unit: 'dozen',
      stock: 36,
      imageUrl: 'https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?auto=format&fit=crop&w=900&q=80',
      farm: farmByName.get('Meadowbrook Pasture Co-op'),
      season: 'Year-Round',
      featured: true,
      harvestDate: daysAgo(0),
      rating: 5.0,
      numReviews: 63,
    },
    {
      name: 'Grass-Fed Cultured Farm Butter',
      description: 'Small-batch salted cultured butter churned from A2 grass-fed cream with a delicate hazelnut finish.',
      category: 'Dairy & Eggs',
      price: 8.5,
      unit: '8 oz block',
      stock: 22,
      imageUrl: 'https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d?auto=format&fit=crop&w=900&q=80',
      farm: farmByName.get('Meadowbrook Pasture Co-op'),
      season: 'Year-Round',
      featured: false,
      harvestDate: daysAgo(2),
      rating: 4.9,
      numReviews: 29,
    },
    {
      name: 'Raw Wildflower Meadow Honey',
      description: 'Unfiltered, cold-extracted wildflower honey rich in local pollen and natural enzymes from orchard apiaries.',
      category: 'Grains & Honey',
      price: 12.99,
      unit: '12 oz jar',
      stock: 30,
      imageUrl: 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=900&q=80',
      farm: farmByName.get('Sunridge Orchard & Apiary'),
      season: 'Year-Round',
      featured: true,
      harvestDate: daysAgo(5),
      rating: 4.9,
      numReviews: 41,
    },
    {
      name: 'Stone-Ground Einkorn Flour',
      description: 'Ancient unhybridized wheat stone-milled to order for nutty, digestible sourdough loaves and pastries.',
      category: 'Grains & Honey',
      price: 9.5,
      unit: '2 lb bag',
      stock: 25,
      imageUrl: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=900&q=80',
      farm: farmByName.get('Meadowbrook Pasture Co-op'),
      season: 'Year-Round',
      featured: false,
      harvestDate: daysAgo(4),
      rating: 4.8,
      numReviews: 17,
    },
  ];
}

/**
 * Seeds farms, products, and optional dev users (read from env vars).
 * @param {{ clearExisting?: boolean }} options
 */
async function seedDatabase({ clearExisting = false } = {}) {
  if (clearExisting) {
    await Promise.all([Product.deleteMany({}), Farm.deleteMany({}), User.deleteMany({})]);
  }

  const farmDocs = await Promise.all(
    SAMPLE_FARMS.map((farm) =>
      Farm.findOneAndUpdate(
        { slug: slugify(farm.name) },
        { ...farm, slug: slugify(farm.name) },
        { upsert: true, new: true }
      )
    )
  );

  const farmByName = new Map(farmDocs.map((f) => [f.name, f._id]));
  const products = buildSampleProducts(farmByName);

  await Promise.all(
    products.map((prod) =>
      Product.findOneAndUpdate(
        { slug: slugify(prod.name) },
        { ...prod, slug: slugify(prod.name) },
        { upsert: true, new: true }
      )
    )
  );

  // Create seeded users only when explicitly configured in environment variables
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
        phone: '555-0101',
        address: {
          street: '420 Willow Creek Rd',
          city: 'Sonoma',
          state: 'CA',
          postalCode: '95476',
        },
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
        phone: '555-0199',
        address: {
          street: '742 Evergreen Terrace',
          city: 'Portland',
          state: 'OR',
          postalCode: '97205',
        },
      });
    }
  }

  console.log(`[Seed] Seeded ${farmDocs.length} farms and ${products.length} organic products.`);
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

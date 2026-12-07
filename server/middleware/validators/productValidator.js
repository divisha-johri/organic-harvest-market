const { z } = require('zod');
const { CATEGORIES, SEASONS } = require('../../models/Product');

const objectIdRegex = /^[a-f\d]{24}$/i;

const productBodySchema = z.object({
  name: z.string().trim().min(2, 'Product name must be at least 2 characters').max(120),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(1500),
  category: z.enum(CATEGORIES),
  price: z.coerce.number().positive('Price must be greater than 0'),
  unit: z.string().trim().min(1, 'Unit is required').max(30),
  stock: z.coerce.number().int().min(0, 'Stock cannot be negative'),
  imageUrl: z.string().trim().url('Image URL must be a valid URL').optional().or(z.literal('')),
  farm: z.string().regex(objectIdRegex, 'Valid farm ID is required'),
  isOrganicCertified: z.boolean().optional().default(true),
  harvestDate: z.coerce.date().optional(),
  season: z.enum(SEASONS).optional().default('Year-Round'),
  featured: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
});

const createProductSchema = {
  body: productBodySchema,
};

const updateProductSchema = {
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid product ID'),
  }),
  body: productBodySchema.partial(),
};

const productIdParamSchema = {
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid product ID'),
  }),
};

const optionalPositivePrice = z.preprocess(
  (val) => (val === '' || val === null ? undefined : val),
  z.coerce.number().min(0, 'Price filter must be 0 or greater').optional()
);

const productQuerySchema = {
  query: z.object({
    search: z.string().trim().optional(),
    category: z.enum([...CATEGORIES, 'All', '']).optional(),
    farm: z.string().regex(objectIdRegex, 'Invalid farm filter').optional().or(z.literal('')),
    season: z.enum([...SEASONS, 'All', '']).optional(),
    featured: z.enum(['true', 'false']).optional(),
    inStock: z.enum(['true', 'false']).optional(),
    minPrice: optionalPositivePrice,
    maxPrice: optionalPositivePrice,
    sort: z.enum(['newest', 'price_asc', 'price_desc', 'rating']).optional().default('newest'),
    page: z.coerce.number().int().min(1).optional().default(1),
    limit: z.coerce.number().int().min(1).max(50).optional().default(12),
    includeInactive: z.enum(['true', 'false']).optional(),
  }),
};

const validateProductsSchema = {
  body: z.object({
    productIds: z
      .array(z.string().trim().min(1).max(150))
      .min(1, 'At least one product ID is required')
      .max(100, 'Cannot validate more than 100 products at once'),
  }),
};

module.exports = {
  createProductSchema,
  updateProductSchema,
  productIdParamSchema,
  productQuerySchema,
  validateProductsSchema,
};

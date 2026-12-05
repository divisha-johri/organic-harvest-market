const { z } = require('zod');

const objectIdRegex = /^[a-f\d]{24}$/i;

const farmBodySchema = z.object({
  name: z.string().trim().min(2, 'Farm name must be at least 2 characters').max(100),
  farmerName: z.string().trim().min(2, 'Farmer name is required').max(80),
  location: z.string().trim().min(2, 'Location is required').max(120),
  region: z.string().trim().max(80).optional().default('Local Valley'),
  bio: z.string().trim().min(10, 'Bio must be at least 10 characters').max(1000),
  certifications: z.array(z.string().trim().min(1)).optional().default(['USDA Organic']),
  imageUrl: z.string().trim().url('Image URL must be a valid URL').optional().or(z.literal('')),
  establishedYear: z.coerce.number().int().min(1900).max(2100).optional().default(2015),
  isActive: z.boolean().optional().default(true),
});

const createFarmSchema = { body: farmBodySchema };

const updateFarmSchema = {
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid farm ID'),
  }),
  body: farmBodySchema.partial(),
};

const farmIdParamSchema = {
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid farm ID'),
  }),
};

module.exports = {
  createFarmSchema,
  updateFarmSchema,
  farmIdParamSchema,
};

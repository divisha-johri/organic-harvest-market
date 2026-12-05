const { z } = require('zod');

const objectIdRegex = /^[a-f\d]{24}$/i;

const productReviewsQuerySchema = {
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid product ID'),
  }),
  query: z.object({
    page: z.coerce.number().int().min(1).optional().default(1),
    limit: z.coerce.number().int().min(1).max(50).optional().default(5),
  }),
};

const createReviewSchema = {
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid product ID'),
  }),
  body: z.object({
    rating: z.coerce.number().int().min(1, 'Rating must be between 1 and 5').max(5, 'Rating must be between 1 and 5'),
    comment: z
      .string()
      .trim()
      .min(3, 'Comment must be at least 3 characters')
      .max(500, 'Comment cannot exceed 500 characters'),
  }),
};

const updateReviewSchema = {
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid review ID'),
  }),
  body: z
    .object({
      rating: z.coerce.number().int().min(1, 'Rating must be between 1 and 5').max(5, 'Rating must be between 1 and 5').optional(),
      comment: z
        .string()
        .trim()
        .min(3, 'Comment must be at least 3 characters')
        .max(500, 'Comment cannot exceed 500 characters')
        .optional(),
    })
    .refine((data) => data.rating !== undefined || data.comment !== undefined, {
      message: 'Provide at least rating or comment to update',
    }),
};

const reviewIdParamSchema = {
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid review ID'),
  }),
};

module.exports = {
  productReviewsQuerySchema,
  createReviewSchema,
  updateReviewSchema,
  reviewIdParamSchema,
};

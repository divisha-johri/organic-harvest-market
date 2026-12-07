const { z } = require('zod');
const {
  INDIAN_STATES_AND_UTS,
  INDIA_PINCODE_REGEX,
  INDIA_PHONE_REGEX,
  ADDRESS_TYPES,
  normalizeIndianState,
  isPlausibleIndianStreet,
} = require('../../utils/indiaData');

const objectIdRegex = /^[a-f\d]{24}$/i;

const indianStateSchema = z
  .string()
  .trim()
  .transform((val) => normalizeIndianState(val) || val)
  .refine((val) => INDIAN_STATES_AND_UTS.includes(val), {
    message: 'Select a valid Indian state or Union Territory',
  });

const indianPhoneSchema = z
  .string()
  .trim()
  .regex(INDIA_PHONE_REGEX, 'Enter a valid 10-digit Indian mobile number starting with 6-9');

const indianPincodeSchema = z
  .string()
  .trim()
  .regex(INDIA_PINCODE_REGEX, 'Enter a valid 6-digit Indian pincode (cannot start with 0)');

const indianAddressBodySchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(100),
  phone: indianPhoneSchema,
  street: z
    .string()
    .trim()
    .min(8, 'Street / delivery address must be at least 8 characters')
    .max(150)
    .refine(isPlausibleIndianStreet, {
      message: 'Please enter a valid street or locality address (avoid random characters)',
    }),
  landmark: z.string().trim().max(120).optional().default(''),
  locality: z.string().trim().max(120).optional().default(''),
  pincode: indianPincodeSchema,
  city: z.string().trim().min(2, 'City / District is required').max(80),
  state: indianStateSchema,
  country: z.literal('India', {
    errorMap: () => ({ message: 'Delivery is only available within India' }),
  }).default('India'),
  addressType: z.enum(ADDRESS_TYPES).optional().default('Home'),
  isDefault: z.boolean().optional().default(false),
  coordinates: z
    .object({
      lat: z.coerce.number().min(-90, 'Invalid latitude').max(90, 'Invalid latitude'),
      lng: z.coerce.number().min(-180, 'Invalid longitude').max(180, 'Invalid longitude'),
    })
    .nullish()
    .transform((val) => val || undefined),
});

const legacyProfileAddressSchema = z.object({
  street: z.string().trim().max(150).optional().default(''),
  city: z.string().trim().max(80).optional().default(''),
  state: z.string().trim().max(80).optional().default(''),
  postalCode: z.string().trim().max(20).optional().default(''),
});

const optionalProfilePhoneSchema = z.preprocess(
  (val) => (typeof val === 'string' && val.trim() === '' ? '' : val),
  z.union([z.literal(''), indianPhoneSchema])
);

const registerSchema = {
  body: z.object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
    email: z.string().trim().email('Please provide a valid email address').toLowerCase(),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(128, 'Password cannot exceed 128 characters'),
    phone: optionalProfilePhoneSchema.optional().default(''),
    address: legacyProfileAddressSchema.optional(),
  }),
};

const loginSchema = {
  body: z.object({
    email: z.string().trim().email('Please provide a valid email address').toLowerCase(),
    password: z.string().min(1, 'Password is required'),
    rememberMe: z.boolean().optional().default(true),
  }),
};

const googleAuthSchema = {
  body: z.object({
    credential: z.string().trim().min(10, 'Google credential token is required'),
  }),
};

const forgotPasswordSchema = {
  body: z.object({
    email: z.string().trim().email('Please provide a valid email address').toLowerCase(),
  }),
};

const resetPasswordSchema = {
  body: z.object({
    token: z.string().trim().min(10, 'Reset token is required'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(128, 'Password cannot exceed 128 characters'),
  }),
};

const updateProfileSchema = {
  body: z.object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80).optional(),
    phone: optionalProfilePhoneSchema.optional(),
    address: legacyProfileAddressSchema.optional(),
  }),
};

const addAddressSchema = {
  body: indianAddressBodySchema,
};

const updateAddressSchema = {
  params: z.object({
    addressId: z.string().regex(objectIdRegex, 'Invalid address ID'),
  }),
  body: indianAddressBodySchema,
};

const addressIdParamSchema = {
  params: z.object({
    addressId: z.string().regex(objectIdRegex, 'Invalid address ID'),
  }),
};

module.exports = {
  registerSchema,
  loginSchema,
  googleAuthSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  updateProfileSchema,
  addAddressSchema,
  updateAddressSchema,
  addressIdParamSchema,
};

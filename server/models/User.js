const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const {
  INDIAN_STATES_AND_UTS,
  INDIA_PINCODE_REGEX,
  INDIA_PHONE_REGEX,
  ADDRESS_TYPES,
  normalizeIndianState,
} = require('../utils/indiaData');

const legacyAddressSchema = new mongoose.Schema(
  {
    street: { type: String, trim: true, default: '' },
    city: { type: String, trim: true, default: '' },
    state: { type: String, trim: true, default: '' },
    postalCode: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const savedIndianAddressSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Full name must be at least 2 characters'],
      maxlength: [100, 'Full name cannot exceed 100 characters'],
    },
    phone: {
      type: String,
      required: [true, 'Indian mobile number is required'],
      trim: true,
      match: [INDIA_PHONE_REGEX, 'Enter a valid 10-digit Indian mobile number starting with 6-9'],
    },
    street: {
      type: String,
      required: [true, 'Street / delivery address is required'],
      trim: true,
      minlength: [8, 'Street / delivery address must be at least 8 characters'],
      maxlength: [150, 'Address cannot exceed 150 characters'],
    },
    landmark: {
      type: String,
      trim: true,
      maxlength: [120, 'Landmark cannot exceed 120 characters'],
      default: '',
    },
    locality: {
      type: String,
      trim: true,
      maxlength: [120, 'Area / Post Office cannot exceed 120 characters'],
      default: '',
    },
    pincode: {
      type: String,
      required: [true, '6-digit Indian pincode is required'],
      trim: true,
      match: [INDIA_PINCODE_REGEX, 'Enter a valid 6-digit Indian pincode (cannot start with 0)'],
    },
    city: {
      type: String,
      required: [true, 'City / District is required'],
      trim: true,
      minlength: [2, 'City / District must be at least 2 characters'],
      maxlength: [80, 'City / District cannot exceed 80 characters'],
    },
    state: {
      type: String,
      required: [true, 'Indian state / UT is required'],
      trim: true,
      set: (v) => normalizeIndianState(v) || v,
      enum: {
        values: INDIAN_STATES_AND_UTS,
        message: 'Select a valid Indian state or Union Territory',
      },
    },
    country: {
      type: String,
      required: true,
      default: 'India',
      enum: {
        values: ['India'],
        message: 'Delivery is only available within India',
      },
    },
    addressType: {
      type: String,
      enum: ADDRESS_TYPES,
      default: 'Home',
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
    coordinates: {
      lat: { type: Number, min: -90, max: 90 },
      lng: { type: Number, min: -180, max: 180 },
    },
  },
  { _id: true }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [
        function passwordRequired() {
          return this.authProvider !== 'google';
        },
        'Password is required',
      ],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false,
    },
    authProvider: {
      type: String,
      enum: ['local', 'google'],
      default: 'local',
    },
    googleId: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
      default: undefined,
    },
    avatar: {
      type: String,
      trim: true,
      default: '',
    },
    resetPasswordToken: {
      type: String,
      select: false,
      default: null,
    },
    resetPasswordExpiresAt: {
      type: Date,
      select: false,
      default: null,
    },
    role: {
      type: String,
      enum: ['customer', 'admin'],
      default: 'customer',
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    address: {
      type: legacyAddressSchema,
      default: () => ({}),
    },
    addresses: {
      type: [savedIndianAddressSchema],
      default: [],
    },
  },
  { timestamps: true }
);

/**
 * Hash password before saving whenever it has been modified.
 */
userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password') || !this.password) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

/**
 * Compare plaintext candidate password against stored bcrypt hash.
 */
userSchema.methods.comparePassword = function comparePassword(candidatePassword) {
  if (!this.password) return Promise.resolve(false);
  return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);

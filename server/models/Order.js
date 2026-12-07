const mongoose = require('mongoose');
const {
  INDIAN_STATES_AND_UTS,
  INDIA_PINCODE_REGEX,
  INDIA_PHONE_REGEX,
  ADDRESS_TYPES,
  normalizeIndianState,
} = require('../utils/indiaData');

const ORDER_STATUSES = ['pending', 'confirmed', 'harvesting', 'shipped', 'delivered', 'cancelled'];
const PAYMENT_METHODS = ['card', 'cod'];
const PAYMENT_STATUSES = ['pending', 'paid', 'failed'];

const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    name: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    unit: { type: String, required: true },
    imageUrl: { type: String, default: '' },
    farmName: { type: String, default: '' },
  },
  { _id: false }
);

const shippingAddressSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    street: { type: String, required: true, trim: true },
    landmark: { type: String, trim: true, default: '' },
    locality: { type: String, trim: true, default: '' },
    city: { type: String, required: true, trim: true },
    state: {
      type: String,
      required: true,
      trim: true,
      set: (v) => normalizeIndianState(v) || v,
      enum: {
        values: INDIAN_STATES_AND_UTS,
        message: 'Select a valid Indian state or Union Territory',
      },
    },
    pincode: {
      type: String,
      required: [true, '6-digit Indian pincode is required'],
      trim: true,
      match: [INDIA_PINCODE_REGEX, 'Enter a valid 6-digit Indian pincode (cannot start with 0)'],
    },
    postalCode: { type: String, trim: true, default: '' },
    phone: {
      type: String,
      required: [true, 'Indian mobile number is required'],
      trim: true,
      match: [INDIA_PHONE_REGEX, 'Enter a valid 10-digit Indian mobile number starting with 6-9'],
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
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    items: {
      type: [orderItemSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'Order must contain at least one item',
      },
    },
    shippingAddress: {
      type: shippingAddressSchema,
      required: true,
    },
    paymentMethod: {
      type: String,
      enum: PAYMENT_METHODS,
      default: 'card',
    },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: 'pending',
    },
    itemsPrice: { type: Number, required: true, min: 0 },
    couponCode: { type: String, trim: true, uppercase: true, default: null },
    discountAmount: { type: Number, min: 0, default: 0 },
    shippingPrice: { type: Number, required: true, min: 0 },
    taxPrice: { type: Number, required: true, min: 0 },
    totalPrice: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ORDER_STATUSES,
      default: 'pending',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
  },
  { timestamps: true }
);

orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ user: 1, couponCode: 1 });
orderSchema.index({ createdAt: -1 });
orderSchema.index({ status: 1 });

module.exports = mongoose.model('Order', orderSchema);
module.exports.ORDER_STATUSES = ORDER_STATUSES;
module.exports.PAYMENT_METHODS = PAYMENT_METHODS;

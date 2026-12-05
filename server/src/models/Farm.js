const mongoose = require('mongoose');

const farmSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Farm name is required'],
      trim: true,
      unique: true,
      maxlength: [100, 'Farm name cannot exceed 100 characters'],
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    farmerName: {
      type: String,
      required: [true, 'Farmer name is required'],
      trim: true,
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
    },
    region: {
      type: String,
      trim: true,
      default: 'Local Valley',
    },
    bio: {
      type: String,
      required: [true, 'Farm story is required'],
      trim: true,
      maxlength: [1000, 'Bio cannot exceed 1000 characters'],
    },
    certifications: {
      type: [String],
      default: ['USDA Organic'],
    },
    imageUrl: {
      type: String,
      trim: true,
      default: 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=900&q=80',
    },
    establishedYear: {
      type: Number,
      min: 1900,
      max: 2100,
      default: 2015,
    },
    rating: {
      type: Number,
      min: 1,
      max: 5,
      default: 4.9,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Farm', farmSchema);

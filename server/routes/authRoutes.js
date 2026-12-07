const express = require('express');
const {
  register,
  login,
  googleAuth,
  forgotPassword,
  resetPassword,
  logout,
  getMe,
  updateProfile,
  addAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const {
  registerSchema,
  loginSchema,
  googleAuthSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  updateProfileSchema,
  addAddressSchema,
  updateAddressSchema,
  addressIdParamSchema,
} = require('../middleware/validators/authValidator');

const router = express.Router();

router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);
router.post('/google', validate(googleAuthSchema), googleAuth);
router.post('/forgot-password', validate(forgotPasswordSchema), forgotPassword);
router.post('/reset-password', validate(resetPasswordSchema), resetPassword);
router.post('/logout', logout);
router.get('/me', protect, getMe);
router.put('/profile', protect, validate(updateProfileSchema), updateProfile);

router.post('/addresses', protect, validate(addAddressSchema), addAddress);
router.put('/addresses/:addressId', protect, validate(updateAddressSchema), updateAddress);
router.delete('/addresses/:addressId', protect, validate(addressIdParamSchema), deleteAddress);
router.patch('/addresses/:addressId/default', protect, validate(addressIdParamSchema), setDefaultAddress);

module.exports = router;

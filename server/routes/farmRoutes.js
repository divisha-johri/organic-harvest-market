const express = require('express');
const {
  getFarms,
  getFarmById,
  createFarm,
  updateFarm,
  deleteFarm,
} = require('../controllers/farmController');
const { protect, optionalAuth, authorize } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const {
  createFarmSchema,
  updateFarmSchema,
  farmIdParamSchema,
} = require('../middleware/validators/farmValidator');

const router = express.Router();

router.get('/', optionalAuth, getFarms);
router.get('/:id', validate(farmIdParamSchema), getFarmById);
router.post('/', protect, authorize('admin'), validate(createFarmSchema), createFarm);
router.put('/:id', protect, authorize('admin'), validate(updateFarmSchema), updateFarm);
router.delete('/:id', protect, authorize('admin'), validate(farmIdParamSchema), deleteFarm);

module.exports = router;

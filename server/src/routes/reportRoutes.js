const express = require('express');
const {
  getOccupancyReport,
  getComplaintReport,
  getAllotmentReport,
} = require('../controllers/reportsController');
const { protect, authorize } = require('../middleware/auth');
const { ROLES } = require('../config/constants');

const router = express.Router();

// Reports are for administrators only.
router.use(protect, authorize(ROLES.ADMIN));

router.get('/occupancy', getOccupancyReport);
router.get('/complaints', getComplaintReport);
router.get('/allotments', getAllotmentReport);

module.exports = router;

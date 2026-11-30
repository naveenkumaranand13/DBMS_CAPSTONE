const express = require('express');
const {
  createComplaint,
  listComplaints,
  getComplaint,
  assignComplaint,
  updateComplaintStatus,
  addRemark,
} = require('../controllers/complaintController');
const { protect, authorize } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { uploadComplaintImage } = require('../middleware/upload');
const { objectIdParam, paginationRules, sortRule } = require('../validators/common');
const {
  createComplaintRules,
  listComplaintRules,
  assignComplaintRules,
  updateComplaintStatusRules,
  addRemarkRules,
} = require('../validators/complaintValidators');
const { ROLES } = require('../config/constants');

const router = express.Router();

router.use(protect);

router.post(
  '/',
  authorize(ROLES.STUDENT),
  uploadComplaintImage,
  createComplaintRules,
  validate,
  createComplaint
);

router.get(
  '/',
  paginationRules,
  sortRule,
  listComplaintRules,
  validate,
  listComplaints
);

router.get('/:id', objectIdParam(), validate, getComplaint);

router.patch(
  '/:id/assign',
  authorize(ROLES.WARDEN, ROLES.ADMIN),
  objectIdParam(),
  assignComplaintRules,
  validate,
  assignComplaint
);
router.patch(
  '/:id/status',
  authorize(ROLES.WARDEN, ROLES.ADMIN),
  objectIdParam(),
  updateComplaintStatusRules,
  validate,
  updateComplaintStatus
);
router.patch(
  '/:id/remark',
  authorize(ROLES.WARDEN, ROLES.ADMIN),
  objectIdParam(),
  addRemarkRules,
  validate,
  addRemark
);

module.exports = router;

import express from 'express';
import {
  getUsers,
  updateUser,
  resetUserPassword,
  deleteUser,
} from '../controllers/userController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// Only Admins or Team Leaders can list users. Only Admins can edit/delete/reset password.
router.route('/')
  .get(protect, authorize('Admin', 'Team Leader'), getUsers);

router.route('/:id')
  .put(protect, authorize('Admin'), updateUser)
  .delete(protect, authorize('Admin'), deleteUser);

router.route('/:id/reset-password')
  .put(protect, authorize('Admin'), resetUserPassword);

export default router;

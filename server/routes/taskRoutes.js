import express from 'express';
import {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
  addComment,
  getRecentActivities,
} from '../controllers/taskController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.route('/')
  .get(protect, getTasks)
  .post(protect, authorize('Admin', 'Team Leader'), createTask);

router.route('/activities')
  .get(protect, getRecentActivities);

router.route('/:id')
  .get(protect, getTaskById)
  .put(protect, protect, updateTask)
  .delete(protect, authorize('Admin', 'Team Leader'), deleteTask);

router.route('/:id/comments')
  .post(protect, addComment);

export default router;

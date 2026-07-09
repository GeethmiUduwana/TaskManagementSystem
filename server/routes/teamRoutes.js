import express from 'express';
import {
  getTeams,
  getTeamById,
  createTeam,
  updateTeam,
  deleteTeam,
  getLeaderTeamMembers,
} from '../controllers/teamController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// Specific routes must come before parameterized routes
router.route('/leader/members')
  .get(protect, authorize('Team Leader', 'Admin'), getLeaderTeamMembers);

router.route('/')
  .get(protect, getTeams)
  .post(protect, authorize('Admin'), createTeam);

router.route('/:id')
  .get(protect, getTeamById)
  .put(protect, authorize('Admin', 'Team Leader'), updateTeam)
  .delete(protect, authorize('Admin', 'Team Leader'), deleteTeam);

export default router;

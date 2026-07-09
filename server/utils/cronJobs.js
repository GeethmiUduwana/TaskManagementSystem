import cron from 'node-cron';
import Task from '../models/Task.js';
import Notification from '../models/Notification.js';
import sendEmail from './emailService.js';

export const checkDeadlines = async () => {
  console.log('Running deadline checker cron job...');
  try {
    const today = new Date();
    
    // 1. Check for Tasks due tomorrow
    const tomorrowStart = new Date(today);
    tomorrowStart.setDate(tomorrowStart.getDate() + 1);
    tomorrowStart.setHours(0, 0, 0, 0);

    const tomorrowEnd = new Date(today);
    tomorrowEnd.setDate(tomorrowEnd.getDate() + 1);
    tomorrowEnd.setHours(23, 59, 59, 999);

    const dueTomorrowTasks = await Task.find({
      dueDate: { $gte: tomorrowStart, $lte: tomorrowEnd },
      status: { $ne: 'Completed' },
    }).populate('assignedUsers', 'username email');

    for (const task of dueTomorrowTasks) {
      if (task.assignedUsers && task.assignedUsers.length > 0) {
        const userIds = task.assignedUsers.map((u) => u._id);

        // Check if "DeadlineTomorrow" notification already exists to avoid duplication
        const existingNotif = await Notification.findOne({
          user: userIds[0],
          type: 'DeadlineTomorrow',
          text: { $regex: task.title },
        });

        if (!existingNotif) {
          // Create in-app notifications
          const notifications = userIds.map((userId) => ({
            user: userId,
            text: `Task "${task.title}" is due tomorrow!`,
            type: 'DeadlineTomorrow',
          }));
          await Notification.insertMany(notifications);

          // Send emails
          for (const user of task.assignedUsers) {
            await sendEmail({
              email: user.email,
              subject: `Task Deadline Approaching: ${task.title}`,
              message: `Hi ${user.username},\n\nThis is a reminder that the task "${task.title}" assigned to you is due tomorrow (${new Date(task.dueDate).toLocaleDateString()}).\n\nPlease review it and complete any checklist items.\n\nBest,\nTask Management System`,
            });
          }
        }
      }
    }

    // 2. Check for Overdue Tasks
    const overdueTasks = await Task.find({
      dueDate: { $lt: today },
      status: { $ne: 'Completed' },
    }).populate('assignedUsers', 'username email');

    for (const task of overdueTasks) {
      if (task.assignedUsers && task.assignedUsers.length > 0) {
        const userIds = task.assignedUsers.map((u) => u._id);

        // Check if "OverdueTask" notification already exists to avoid duplication
        const existingNotif = await Notification.findOne({
          user: userIds[0],
          type: 'OverdueTask',
          text: { $regex: task.title },
        });

        if (!existingNotif) {
          // Create in-app notifications
          const notifications = userIds.map((userId) => ({
            user: userId,
            text: `Task "${task.title}" is overdue!`,
            type: 'OverdueTask',
          }));
          await Notification.insertMany(notifications);

          // Send emails
          for (const user of task.assignedUsers) {
            await sendEmail({
              email: user.email,
              subject: `Task Overdue Alert: ${task.title}`,
              message: `Hi ${user.username},\n\nWarning: the task "${task.title}" assigned to you is overdue. It was due on ${new Date(task.dueDate).toLocaleDateString()}.\n\nPlease update its status as soon as possible.\n\nBest,\nTask Management System`,
            });
          }
        }
      }
    }

    console.log(`Deadline checker finished. Found ${dueTomorrowTasks.length} tasks due tomorrow, and ${overdueTasks.length} overdue tasks.`);
  } catch (error) {
    console.error(`Error in deadline checker cron job: ${error.message}`);
  }
};

// Start the cron scheduler (Daily at midnight: 0 0 * * *)
const startScheduler = () => {
  cron.schedule('0 0 * * *', checkDeadlines);
  console.log('Background Cron Scheduler initialized (Daily check at 00:00).');
};

export default startScheduler;

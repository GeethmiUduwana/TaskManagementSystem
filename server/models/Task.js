import mongoose from 'mongoose';

const commentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    text: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

const checklistItemSchema = new mongoose.Schema({
  text: {
    type: String,
    required: true,
  },
  isCompleted: {
    type: Boolean,
    default: false,
  },
  assignedMember: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
});

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Please add a task title'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    dueDate: {
      type: Date,
      required: [true, 'Please add a due date'],
    },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Critical'],
      default: 'Medium',
    },
    status: {
      type: String,
      enum: ['Todo', 'In Progress', 'Review', 'Completed'],
      default: 'Todo',
    },
    category: {
      type: String,
      default: 'General',
    },
    checklist: [checklistItemSchema],
    tags: [String],
    estimatedHours: {
      type: Number,
      default: 0,
    },
    attachmentLink: {
      type: String,
      default: '',
    },
    assignedUsers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    comments: [commentSchema],
    progress: {
      type: Number,
      default: 0,
    },
    completionDate: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

// Automatic progress and status calculation pre-save hook
taskSchema.pre('save', function (next) {
  if (this.checklist && this.checklist.length > 0) {
    const completedCount = this.checklist.filter((item) => item.isCompleted).length;
    this.progress = Math.round((completedCount / this.checklist.length) * 100);

    // Auto-update status based on checklist completion rules
    if (this.progress === 0) {
      this.status = 'Todo';
    } else if (this.progress === 100) {
      this.status = 'Completed';
      this.completionDate = this.completionDate || new Date();
    } else {
      this.status = 'In Progress';
      this.completionDate = undefined;
    }
  } else {
    // If no checklist, adjust progress to match manual status updates
    if (this.status === 'Completed') {
      this.progress = 100;
      this.completionDate = this.completionDate || new Date();
    } else if (this.status === 'Todo') {
      this.progress = 0;
      this.completionDate = undefined;
    } else if (this.status === 'In Progress' && (this.progress === 0 || this.progress === 100)) {
      this.progress = 50;
      this.completionDate = undefined;
    } else if (this.status === 'Review' && (this.progress === 0 || this.progress === 100)) {
      this.progress = 90;
      this.completionDate = undefined;
    }
  }
  next();
});

const Task = mongoose.model('Task', taskSchema);
export default Task;

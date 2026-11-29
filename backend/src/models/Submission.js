const mongoose = require('mongoose');

const submissionSchema = new mongoose.Schema(
  {
    assignment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Assignment',
      required: true,
      index: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['Pending', 'In Progress', 'Submitted', 'Reviewed'],
      default: 'Pending',
    },
    submissionText: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: '',
    },
    submissionLink: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    submittedAt: {
      type: Date,
      default: null,
    },
    grade: {
      type: Number,
      default: null,
      min: 0,
      max: 1000,
    },
    feedback: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

submissionSchema.index({ assignment: 1, student: 1 }, { unique: true });

module.exports = mongoose.model('Submission', submissionSchema);

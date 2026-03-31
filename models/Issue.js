const mongoose = require("mongoose");

const IssueSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },

    // Store local web path like `/uploads/<filename>` (set by multer).
    imagePath: { type: String, required: true },

    priority: {
      type: String,
      required: true,
      enum: ["low", "medium", "high"],
      default: "medium",
      index: true,
    },

    status: {
      type: String,
      required: true,
      enum: ["pending", "assigned", "resolved"],
      default: "pending",
      index: true,
    },

    // Citizen who created the complaint.
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

    // Authority assigned to handle it (null until admin assigns).
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },

    // Required by your prompt: `dateCreated` (separate from timestamps).
    dateCreated: { type: Date, required: true, default: () => new Date() },
  },
  {
    // Keep default `createdAt/updatedAt` off; we only need `dateCreated`.
    timestamps: false,
  }
);

// Speed up authority lookups: authority can only see assignedTo = authorityId.
IssueSchema.index({ assignedTo: 1, status: 1 });

module.exports = mongoose.model("Issue", IssueSchema);


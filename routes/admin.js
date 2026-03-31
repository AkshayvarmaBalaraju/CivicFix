const express = require("express");
const path = require("path");
const fs = require("fs");
const mongoose = require("mongoose");

const Issue = require("../models/Issue");
const User = require("../models/User");
const { requireRole } = require("../middleware/authMiddleware");

const router = express.Router();

// All admin actions require role = admin.
router.use(requireRole(["admin"]));

// View all complaints.
router.get("/complaints", async (req, res) => {
  try {
    const issues = await Issue.find()
      .populate("createdBy", "name email")
      .populate("assignedTo", "name email")
      .sort({ dateCreated: -1 });

    return res.json({ issues });
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch complaints." });
  }
});

// View all citizens (role=user).
router.get("/users", async (req, res) => {
  try {
    const users = await User.find({ role: "user" }).select("name email role").sort({ createdAt: -1 });
    return res.json({ users });
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch users." });
  }
});

// View all authorities (role=authority).
router.get("/authorities", async (req, res) => {
  try {
    const users = await User.find({ role: "authority" }).select("name email role").sort({ createdAt: -1 });
    return res.json({ users });
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch authorities." });
  }
});

// Assign complaint to an authority.
//
// When assigning:
//  - Admin selects: Complaint + Authority
//  - Update:
//      assignedTo = authorityId
//      status = "assigned"
router.post("/assign", async (req, res) => {
  try {
    const { issueId, authorityId } = req.body || {};

    if (!issueId || !authorityId) {
      return res.status(400).json({ error: "issueId and authorityId are required." });
    }

    if (!mongoose.isValidObjectId(issueId) || !mongoose.isValidObjectId(authorityId)) {
      return res.status(400).json({ error: "Invalid issueId or authorityId." });
    }

    const authority = await User.findById(authorityId);
    if (!authority || authority.role !== "authority") {
      return res.status(400).json({ error: "authorityId must belong to a user with role `authority`." });
    }

    const issue = await Issue.findById(issueId);
    if (!issue) return res.status(404).json({ error: "Issue not found." });

    issue.assignedTo = authorityId;
    issue.status = "assigned";
    await issue.save();

    return res.json({ message: "Complaint assigned.", issue });
  } catch (err) {
    return res.status(500).json({ error: "Failed to assign complaint." });
  }
});

// Delete a complaint.
// Also deletes the locally stored uploaded image (if it exists).
router.delete("/complaints/:id", async (req, res) => {
  try {
    const issue = await Issue.findById(req.params.id);
    if (!issue) return res.status(404).json({ error: "Issue not found." });

    // Delete DB document first.
    await Issue.findByIdAndDelete(req.params.id);

    // Remove uploaded file from disk (optional; ignore if missing).
    if (issue.imagePath) {
      const filename = path.basename(issue.imagePath); // `/uploads/<filename>` -> `<filename>`
      const absPath = path.join(__dirname, "..", "uploads", filename);
      try {
        if (fs.existsSync(absPath)) fs.unlinkSync(absPath);
      } catch (_) {
        // ignore cleanup errors
      }
    }

    return res.json({ message: "Complaint deleted." });
  } catch (err) {
    return res.status(500).json({ error: "Failed to delete complaint." });
  }
});

// Admin can change status:
//  - pending
//  - assigned
//  - resolved
router.put("/complaints/:id/status", async (req, res) => {
  try {
    const { status } = req.body || {};

    if (!["pending", "assigned", "resolved"].includes(status)) {
      return res.status(400).json({ error: "status must be pending/assigned/resolved." });
    }

    const issue = await Issue.findById(req.params.id);
    if (!issue) return res.status(404).json({ error: "Issue not found." });

    issue.status = status;
    await issue.save();

    return res.json({ message: "Status updated.", issue });
  } catch (err) {
    return res.status(500).json({ error: "Failed to update status." });
  }
});

module.exports = router;


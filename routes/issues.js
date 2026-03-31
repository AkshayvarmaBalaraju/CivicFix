const express = require("express");
const path = require("path");
const fs = require("fs");
const multer = require("multer");
const mongoose = require("mongoose");

const Issue = require("../models/Issue");
const { requireRole } = require("../middleware/authMiddleware");

const router = express.Router();

// Multer config: save uploaded images locally under `/uploads`.
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, "..", "uploads"));
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase() || ".jpg";
    const safeExt = ext.replace(/[^.a-z0-9]/gi, "");
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${safeExt}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    if (!file.mimetype || !file.mimetype.startsWith("image/")) {
      return cb(new Error("Only image uploads are allowed."), false);
    }
    cb(null, true);
  },
});

// Citizen creates a complaint.
// Stores in MongoDB:
//  - title, description, location, imagePath
//  - status = "pending"
//  - createdBy = userId
//  - assignedTo = null
//  - dateCreated
router.post(
  "/",
  requireRole(["user"]),
  upload.single("image"),
  async (req, res) => {
    try {
      const { title, description, location, priority } = req.body || {};

      if (!title || !description || !location) {
        return res.status(400).json({ error: "title, description, and location are required." });
      }

      const validPriorities = ["low", "medium", "high"];
      const resolvedPriority = validPriorities.includes(priority) ? priority : "medium";

      if (!req.file) {
        return res.status(400).json({ error: "Please upload an image (field name: `image`)." });
      }

      const imagePath = `/uploads/${req.file.filename}`;

      const issue = await Issue.create({
        title: String(title).trim(),
        description: String(description).trim(),
        location: String(location).trim(),
        imagePath,
        priority: resolvedPriority,
        status: "pending",
        createdBy: req.user.userId,
        assignedTo: null,
        dateCreated: new Date(),
      });

      return res.status(201).json({ message: "Complaint submitted.", issue });
    } catch (err) {
      // If multer stored a file but DB failed, remove file to avoid orphaned uploads.
      if (req.file && req.file.filename) {
        try {
          const absPath = path.join(__dirname, "..", "uploads", req.file.filename);
          if (fs.existsSync(absPath)) fs.unlinkSync(absPath);
        } catch (_) {
          // Ignore cleanup errors.
        }
      }
      return res.status(500).json({ error: "Failed to submit complaint." });
    }
  }
);

// Citizen dashboard:
// Show all complaints created by that user (any status).
router.get("/mine", requireRole(["user"]), async (req, res) => {
  try {
    const userId = req.user.userId;

    const issues = await Issue.find({ createdBy: userId }).sort({ dateCreated: -1 });
    return res.json({ issues });
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch your complaints." });
  }
});

// Authority dashboard:
// Only show complaints assigned to the logged-in authority.
//
// Important query (per your requirement):
//   Find all issues where:
//     assignedTo = authorityId
router.get("/assigned", requireRole(["authority"]), async (req, res) => {
  try {
    const authorityId = req.user.userId;
    const authorityObjectId = new mongoose.Types.ObjectId(authorityId);

    const issues = await Issue.find({ assignedTo: authorityObjectId }).sort({ dateCreated: -1 });
    return res.json({ issues });
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch assigned complaints." });
  }
});

// Authority can update status:
//  - assigned
//  - resolved
router.put("/:id/status", requireRole(["authority"]), async (req, res) => {
  try {
    const { status } = req.body || {};
    const issueId = req.params.id;

    if (!["assigned", "resolved"].includes(status)) {
      return res.status(400).json({ error: "status must be `assigned` or `resolved`." });
    }

    const authorityId = req.user.userId;
    const issue = await Issue.findById(issueId);
    if (!issue) return res.status(404).json({ error: "Issue not found." });

    // Ensure authority updates only their assigned complaints.
    if (!issue.assignedTo || String(issue.assignedTo) !== String(authorityId)) {
      return res.status(403).json({ error: "Forbidden: not assigned to this authority." });
    }

    issue.status = status;
    await issue.save();

    return res.json({ message: "Status updated.", issue });
  } catch (err) {
    return res.status(500).json({ error: "Failed to update status." });
  }
});

module.exports = router;


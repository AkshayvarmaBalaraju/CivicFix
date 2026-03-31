const express = require("express");
const bcrypt = require("bcrypt");

const User = require("../models/User");
const { requireAuth } = require("../middleware/authMiddleware");

const router = express.Router();

// Register a new citizen (role is always `user` for safety).
router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body || {};

    if (!name || !email || !password) {
      return res.status(400).json({ error: "name, email, and password are required." });
    }

    // Client-provided role is ignored; register is for citizens only.
    const role = "user";

    const existing = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({ error: "Email is already registered." });
    }

    const saltRounds = 10;
    const hash = await bcrypt.hash(String(password), saltRounds);

    const user = await User.create({
      name: String(name).trim(),
      email: String(email).toLowerCase().trim(),
      password: hash,
      role,
    });

    return res.status(201).json({ message: "Registered successfully.", userId: user._id });
  } catch (err) {
    return res.status(500).json({ error: "Registration failed." });
  }
});

// Login logic:
// 1) Find user by email
// 2) Verify password using bcrypt compare
// 3) Store { userId, role } in req.session.user
//    so all dashboards can be protected with middleware.
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({ error: "email and password are required." });
    }

    const user = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (!user) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const ok = await bcrypt.compare(String(password), user.password);
    if (!ok) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    // Store identity + role in the session cookie (cookie-based auth).
    req.session.user = {
      userId: user._id.toString(),
      role: user.role,
    };

    return res.json({
      message: "Login successful.",
      userId: user._id.toString(),
      role: user.role,
      name: user.name,
    });
  } catch (err) {
    return res.status(500).json({ error: "Login failed." });
  }
});

router.post("/logout", requireAuth, async (req, res) => {
  try {
    req.session.destroy(() => {
      return res.json({ message: "Logged out." });
    });
  } catch (err) {
    return res.status(500).json({ error: "Logout failed." });
  }
});

// Helper used by each dashboard to confirm:
// - user is logged in
// - role matches the dashboard page
router.get("/me", requireAuth, async (req, res) => {
  try {
    return res.json({
      userId: req.user.userId,
      role: req.user.role,
    });
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch session user." });
  }
});

module.exports = router;


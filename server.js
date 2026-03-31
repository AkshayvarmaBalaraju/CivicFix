const path = require("path");
const express = require("express");
const session = require("express-session");
const mongoose = require("mongoose");

const authRoutes = require("./routes/auth");
const issuesRoutes = require("./routes/issues");
const adminRoutes = require("./routes/admin");
const User = require("./models/User");

const app = express();

// Use cookie-based sessions (simplest for multi-page HTML apps).
app.use(
  session({
    secret: process.env.SESSION_SECRET || "dev-secret-change-me",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      // For local development over HTTP (no TLS), keep this false.
      secure: false,
      maxAge: 1000 * 60 * 60 * 8, // 8 hours
    },
  })
);

// Parse form submissions & JSON payloads.
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Serve frontend pages.
app.use(express.static(path.join(__dirname, "public")));

// Serve uploaded images from local disk.
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// API routes (used by vanilla JS via fetch()).
app.use("/auth", authRoutes);
app.use("/issues", issuesRoutes);
app.use("/admin", adminRoutes);

async function seedDefaultUsers() {
  // Default accounts required by the prompt.
  const defaults = [
    {
      name: "Admin",
      email: "admin@civicfix.com",
      password: "admin123",
      role: "admin",
    },
    {
      name: "Authority",
      email: "authority@civicfix.com",
      password: "authority123",
      role: "authority",
    },
  ];

  // Lazy-load bcrypt to keep this file focused.
  const bcrypt = require("bcrypt");
  const saltRounds = 10;

  for (const u of defaults) {
    const existing = await User.findOne({ email: u.email });
    if (existing) continue;

    const hash = await bcrypt.hash(u.password, saltRounds);
    await User.create({
      name: u.name,
      email: u.email,
      password: hash,
      role: u.role,
    });
  }
}

async function start() {
  const mongoUri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/civicfix";

  await mongoose.connect(mongoUri);

  // Seed default users so the app works immediately for Admin/Authority.
  await seedDefaultUsers();

  const port = process.env.PORT || 3000;
  app.listen(port, () => {
    // eslint-disable-next-line no-console
    console.log(`CivicFix running at http://localhost:${port}`);
  });
}

start().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err);
  process.exit(1);
});


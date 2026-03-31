const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
      index: true,
    },
    // Store bcrypt hash (never store plaintext passwords).
    password: { type: String, required: true },
    // role: user / authority / admin
    role: {
      type: String,
      required: true,
      enum: ["user", "authority", "admin"],
      default: "user",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", UserSchema);


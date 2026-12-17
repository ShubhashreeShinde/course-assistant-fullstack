const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  passwordHash: String,
  role: {
    type: String,
    enum: ["student", "faculty", "admin"],
    default: "student",
  },
  blocked: { type: Boolean, default: false },
  // Raised when the password is reset or changed, which signs out old logins.
  tokenVersion: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("User", userSchema);

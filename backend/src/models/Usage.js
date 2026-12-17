const mongoose = require("mongoose");

// Request counters for rate limiting. MongoDB deletes them after they expire.
const usageSchema = new mongoose.Schema({
  key: { type: String, unique: true },
  count: { type: Number, default: 0 },
  expiresAt: { type: Date, expires: 0 },
});

module.exports = mongoose.model("Usage", usageSchema);

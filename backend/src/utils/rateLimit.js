const Usage = require("../models/Usage");

// Counts one hit and returns false once `max` is exceeded in the current window.
// Stored in the database so it still works when the host runs several instances.
async function allow(name, max, windowSeconds) {
  const window = Math.floor(Date.now() / (windowSeconds * 1000));
  const usage = await Usage.findOneAndUpdate(
    { key: `${name}:${window}` },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((window + 1) * windowSeconds * 1000) } },
    { upsert: true, returnDocument: "after" }
  );
  return usage.count <= max;
}

module.exports = allow;

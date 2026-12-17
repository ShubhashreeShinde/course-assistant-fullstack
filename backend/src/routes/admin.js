const express = require("express");
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const User = require("../models/User");

const router = express.Router();

// Never includes the password hash.
const publicUser = (u) => ({
  id: String(u._id),
  name: u.name,
  email: u.email,
  role: u.role,
  blocked: Boolean(u.blocked),
});

// Loads the target account. Admins can't change themselves here, so there is
// no way to lock yourself out by accident.
router.param("id", async (req, res, next, id) => {
  try {
    const user = mongoose.Types.ObjectId.isValid(id) && (await User.findById(id));
    if (!user) return res.status(404).json({ error: "User not found" });
    if (String(user._id) === req.userId) {
      return res.status(400).json({ error: "You can't change your own account here" });
    }
    req.target = user;
    next();
  } catch (err) {
    next(err);
  }
});

router.get("/users", async (req, res, next) => {
  try {
    const users = await User.find({}).sort({ createdAt: -1 }).limit(500);
    res.json([...users].map(publicUser));
  } catch (err) {
    next(err);
  }
});

router.patch("/users/:id", async (req, res, next) => {
  try {
    const { role, blocked } = req.body;
    if (["student", "faculty", "admin"].includes(role)) req.target.role = role;
    if (typeof blocked === "boolean") req.target.blocked = blocked;
    await req.target.save();
    res.json(publicUser(req.target));
  } catch (err) {
    next(err);
  }
});

router.post("/users/:id/reset-password", async (req, res, next) => {
  try {
    const temporaryPassword = crypto.randomBytes(9).toString("base64url");
    req.target.passwordHash = await bcrypt.hash(temporaryPassword, 10);
    req.target.tokenVersion = (req.target.tokenVersion || 0) + 1;
    await req.target.save();
    res.json({ temporaryPassword });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

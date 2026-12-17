const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const allow = require("../utils/rateLimit");
const authMiddleware = require("../middleware/auth");

const router = express.Router();

// Compared against when an email is unknown, so both failures take as long
// and response times don't reveal who has an account.
const DUMMY_HASH = bcrypt.hashSync("no-such-account", 10);

// Only plain text is accepted, so a request can't smuggle in database operators.
const text = (value) => (typeof value === "string" ? value.trim() : "");

// Older accounts may be stored with capitals, so look for both forms.
const findByEmail = async (email) =>
  (await User.findOne({ email: email.toLowerCase() })) || User.findOne({ email });

function session(user) {
  const payload = { userId: user._id, role: user.role, v: user.tokenVersion || 0 };
  const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: "2d" });
  return { token, user: { id: user._id, name: user.name, email: user.email, role: user.role } };
}

// Slows down password guessing and mass sign-ups from one address.
router.use(async (req, res, next) => {
  try {
    const max = Number(process.env.AUTH_LIMIT_PER_15_MIN) || 100;
    if (await allow(`auth:${req.ip}`, max, 15 * 60)) return next();
    res.status(429).json({ error: "Too many attempts. Please wait a few minutes." });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/config: tells the sign-up form whether to ask for a code
router.get("/config", (req, res) => res.json({ codeRequired: Boolean(process.env.SIGNUP_CODE) }));

// POST /api/auth/register
router.post("/register", async (req, res) => {
  try {
    const name = text(req.body.name);
    const email = text(req.body.email);
    const password = typeof req.body.password === "string" ? req.body.password : "";

    if (process.env.SIGNUP_CODE && text(req.body.code) !== process.env.SIGNUP_CODE) {
      return res.status(403).json({ error: "That sign-up code isn't right. Ask your teacher for it." });
    }
    if (!name || !email || !password) {
      return res.status(400).json({ error: "All fields are required" });
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ error: "Enter a valid email address" });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: "Password must be at least 8 characters" });
    }
    if (await findByEmail(email)) {
      return res.status(400).json({ error: "Email already registered" });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    // role is never read from the request: self-registration is always "student".
    const user = await User.create({ name, email: email.toLowerCase(), passwordHash });
    res.json(session(user));
  } catch (err) {
    if (err.code === 11000) return res.status(400).json({ error: "Email already registered" });
    console.error(err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

// POST /api/auth/login
router.post("/login", async (req, res) => {
  try {
    const email = text(req.body.email);
    const password = typeof req.body.password === "string" ? req.body.password : "";
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password required" });
    }

    const user = await findByEmail(email);
    const matches = await bcrypt.compare(password, user?.passwordHash || DUMMY_HASH);
    if (!user || !matches) {
      return res.status(401).json({ error: "Invalid credentials" });
    }
    if (user.blocked) {
      return res.status(403).json({ error: "This account is blocked. Contact the site admin." });
    }
    res.json(session(user));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

// POST /api/auth/password: change your own password
router.post("/password", authMiddleware, async (req, res, next) => {
  try {
    const current = typeof req.body.currentPassword === "string" ? req.body.currentPassword : "";
    const password = typeof req.body.newPassword === "string" ? req.body.newPassword : "";
    if (password.length < 8) {
      return res.status(400).json({ error: "The new password must be at least 8 characters" });
    }
    const user = await User.findById(req.userId);
    // 400, not 401: a typo here shouldn't log the person out.
    if (!(await bcrypt.compare(current, user.passwordHash))) {
      return res.status(400).json({ error: "Your current password isn't right" });
    }
    user.passwordHash = await bcrypt.hash(password, 10);
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();
    res.json(session(user));
  } catch (err) {
    next(err);
  }
});

module.exports = router;

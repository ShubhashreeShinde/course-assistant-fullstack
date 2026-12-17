require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
const authMiddleware = require("./middleware/auth");

const missing = ["MONGODB_URI", "JWT_SECRET", "GROQ_API_KEY"].filter((k) => !process.env[k]);
if (missing.length) console.error(`Missing environment variables: ${missing.join(", ")}`);

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1); // so req.ip is the visitor's address behind a host's proxy

// The website and API share one address when deployed, so cross-origin
// access is only opened if CLIENT_ORIGIN is set.
if (process.env.CLIENT_ORIGIN) app.use(cors({ origin: process.env.CLIENT_ORIGIN }));
app.use(express.json({ limit: "100kb" }));

// Responses hold personal data, so browsers and proxies must not keep copies.
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

app.get("/api/health", (req, res) => res.json({ status: "ok" }));

// A short secret can be guessed, which would let anyone fake an admin login.
if (process.env.VERCEL && (process.env.JWT_SECRET || "").length < 32) {
  app.use("/api", (req, res) => res.status(503).json({ error: "Server setup: JWT_SECRET must be at least 32 characters." }));
}

app.use("/api", async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    console.error("MongoDB connection error:", err.message);
    res.status(503).json({ error: "Database is unavailable. Please try again shortly." });
  }
});

app.use("/api/auth", require("./routes/auth"));
app.use("/api/courses", require("./routes/courses"));
app.use("/api/conversations", authMiddleware, require("./routes/conversations"));
app.use("/api/chat", authMiddleware, require("./routes/chat"));
app.use("/api/admin", authMiddleware, authMiddleware.adminOnly, require("./routes/admin"));

app.use("/api", (req, res) => res.status(404).json({ error: "Not found" }));

// Anything a route did not handle (bad JSON, unexpected crashes)
app.use((err, req, res, next) => {
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? "Something went wrong" : "Invalid request" });
});

module.exports = app;

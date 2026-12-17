// Starts a normal server for local development (Vercel uses api/index.js).
const app = require("./app");
const connectDB = require("./config/db");

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

connectDB()
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.error("MongoDB connection error:", err.message));

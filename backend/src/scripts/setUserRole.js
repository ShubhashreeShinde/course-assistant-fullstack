// Promotes an existing user to faculty or admin. Public registration
// always creates "student" accounts (see routes/auth.js) as a security
// measure, so this is the intended way to create faculty/admin accounts
// during development or initial platform setup.
//
// Usage:
//   node src/scripts/setUserRole.js user@example.com faculty
//   node src/scripts/setUserRole.js user@example.com admin

require("dotenv").config();
const mongoose = require("mongoose");
const User = require("../models/User");

async function main() {
  const [, , email, role] = process.argv;

  if (!email || !role) {
    console.error("Usage: node src/scripts/setUserRole.js <email> <student|faculty|admin>");
    process.exit(1);
  }

  if (!["student", "faculty", "admin"].includes(role)) {
    console.error(`Invalid role "${role}". Must be one of: student, faculty, admin`);
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGODB_URI);

  const user = await User.findOne({ email });
  if (!user) {
    console.error(`No user found with email ${email}`);
    await mongoose.disconnect();
    process.exit(1);
  }

  user.role = role;
  await user.save();

  console.log(`${email} is now role: ${role}`);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

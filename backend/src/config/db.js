const mongoose = require("mongoose");
const Course = require("../models/Course");
const defaultCourses = require("../data/defaultCourses");

let ready = null;

async function seedCourses() {
  if ((await Course.countDocuments()) > 0) return;
  try {
    await Course.insertMany(defaultCourses);
    console.log(`Seeded ${defaultCourses.length} default courses`);
  } catch (err) {
    if (err.code !== 11000) throw err; // another instance seeded first
  }
}

// Connects once and reuses the connection (needed on serverless hosts).
// A failed attempt is forgotten, so the next request tries again.
function connectDB() {
  if (!ready) {
    ready = mongoose
      .connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 })
      .then(seedCourses)
      .catch((err) => {
        ready = null;
        throw err;
      });
  }
  return ready;
}

module.exports = connectDB;

require("dotenv").config();
const mongoose = require("mongoose");
const Course = require("../models/Course");
const courses = require("../data/defaultCourses");

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log("MongoDB connected for seeding");

  for (const c of courses) {
    const exists = await Course.findOne({ code: c.code });
    if (!exists) {
      await Course.create(c);
      console.log("Seeded course:", c.code);
    } else {
      console.log("Already exists:", c.code);
    }
  }

  await mongoose.disconnect();
  console.log("Seeding done");
}

seed().catch(console.error);

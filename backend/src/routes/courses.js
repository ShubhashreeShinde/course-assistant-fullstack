const express = require("express");
const mongoose = require("mongoose");
const Course = require("../models/Course");
const authMiddleware = require("../middleware/auth");
const { facultyOnly } = authMiddleware;

const router = express.Router();

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

// Only lets a course through fields the client is actually allowed to set.
// Prevents a request body from smuggling in things like _id or an
// unauthorized facultyId.
function pickCourseFields(body) {
  const fields = {};
  const allowed = [
    "code",
    "name",
    "description",
    "syllabusPoints",
    "commonMistakes",
    "exampleProblems",
    "modules",
    "learningObjectives",
    "status",
    "semester",
    "branch",
    "year",
    "color",
  ];
  for (const key of allowed) {
    if (body[key] !== undefined) fields[key] = body[key];
  }
  return fields;
}

// ---------------------------------------------------------------------
// Routes for any logged-in user
// ---------------------------------------------------------------------

// GET /api/courses — published courses only (existing student dashboard).
router.get("/", authMiddleware, async (req, res) => {
  try {
    const courses = await Course.find(
      { status: { $ne: "draft" } },
      "_id code name description status semester branch year color"
    );
    res.json(courses);
  } catch (err) {
    if (err.name === "ValidationError" || err.name === "CastError") {
      return res.status(400).json({ error: "Some course details are invalid" });
    }
    console.error(err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

// ---------------------------------------------------------------------
// Faculty/admin course management
// (must be declared BEFORE "/:id" or Express will try to treat "mine"
// as a course id)
// ---------------------------------------------------------------------

// GET /api/courses/mine — faculty see their own courses, admins see all.
router.get("/mine", authMiddleware, facultyOnly, async (req, res) => {
  try {
    const query = req.userRole === "admin" ? {} : { facultyId: req.userId };
    const courses = await Course.find(query).sort({ updatedAt: -1 });
    res.json(courses);
  } catch (err) {
    if (err.name === "ValidationError" || err.name === "CastError") {
      return res.status(400).json({ error: "Some course details are invalid" });
    }
    console.error(err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

// POST /api/courses — create a course.
router.post("/", authMiddleware, facultyOnly, async (req, res) => {
  try {
    const { code, name } = req.body;
    if (!code || !name) {
      return res.status(400).json({ error: "code and name are required" });
    }

    const fields = pickCourseFields(req.body);
    // New courses default to draft unless explicitly published.
    fields.status = fields.status === "published" ? "published" : "draft";

    // Faculty can only create courses assigned to themselves. Admins may
    // assign to a specific faculty member via facultyId in the body.
    if (req.userRole === "admin" && req.body.facultyId) {
      if (!isValidObjectId(req.body.facultyId)) {
        return res.status(400).json({ error: "Invalid facultyId" });
      }
      fields.facultyId = req.body.facultyId;
    } else {
      fields.facultyId = req.userId;
    }

    const course = await Course.create(fields);
    res.status(201).json(course);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ error: "A course with that code already exists" });
    }
    if (err.name === "ValidationError" || err.name === "CastError") {
      return res.status(400).json({ error: "Some course details are invalid" });
    }
    console.error(err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

// GET /api/courses/:id — any logged-in user, but a draft course is only visible to
// its owning faculty or an admin. Returns 404 (not 403) for a draft a
// caller isn't allowed to see, so it doesn't reveal the course exists.
router.get("/:id", authMiddleware, async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ error: "Course not found" });
    }

    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ error: "Course not found" });
    }

    if (course.status === "draft") {
      const isOwner =
        req.userId && course.facultyId && course.facultyId.toString() === req.userId;
      const isAdmin = req.userRole === "admin";
      if (!isOwner && !isAdmin) {
        return res.status(404).json({ error: "Course not found" });
      }
    }

    // Only the course's teacher and admins need to know who owns it.
    const data = course.toObject ? course.toObject() : { ...course };
    const isOwner = String(data.facultyId) === req.userId;
    if (!isOwner && req.userRole !== "admin") delete data.facultyId;
    res.json(data);
  } catch (err) {
    if (err.name === "ValidationError" || err.name === "CastError") {
      return res.status(400).json({ error: "Some course details are invalid" });
    }
    console.error(err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

// PUT /api/courses/:id — update. Faculty may only edit their own course;
// admins may edit any course.
router.put("/:id", authMiddleware, facultyOnly, async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ error: "Course not found" });
    }

    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ error: "Course not found" });
    }

    const isOwner = course.facultyId && course.facultyId.toString() === req.userId;
    if (req.userRole !== "admin" && !isOwner) {
      return res.status(403).json({ error: "You don't have access to this course" });
    }

    const fields = pickCourseFields(req.body);
    Object.assign(course, fields);

    // Only an admin can reassign a course to a different faculty member.
    if (req.userRole === "admin" && req.body.facultyId !== undefined) {
      if (req.body.facultyId && !isValidObjectId(req.body.facultyId)) {
        return res.status(400).json({ error: "Invalid facultyId" });
      }
      course.facultyId = req.body.facultyId || undefined;
    }

    await course.save();
    res.json(course);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ error: "A course with that code already exists" });
    }
    if (err.name === "ValidationError" || err.name === "CastError") {
      return res.status(400).json({ error: "Some course details are invalid" });
    }
    console.error(err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

// DELETE /api/courses/:id
router.delete("/:id", authMiddleware, facultyOnly, async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(404).json({ error: "Course not found" });
    }

    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ error: "Course not found" });
    }

    const isOwner = course.facultyId && course.facultyId.toString() === req.userId;
    if (req.userRole !== "admin" && !isOwner) {
      return res.status(403).json({ error: "You don't have access to this course" });
    }

    // Note: this does not cascade-delete existing conversations tied to
    // the course. That's an intentional MVP simplification — the chat
    // route (chat.js) looks the course up per-request and will 404 if
    // it's gone, so nothing crashes, but old conversation history won't
    // resolve to a course anymore.
    await Course.deleteOne({ _id: course._id });
    res.json({ ok: true });
  } catch (err) {
    if (err.name === "ValidationError" || err.name === "CastError") {
      return res.status(400).json({ error: "Some course details are invalid" });
    }
    console.error(err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

module.exports = router;

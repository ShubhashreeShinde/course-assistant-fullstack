const mongoose = require("mongoose");

// A single syllabus module (unit) within a course.
const moduleSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    topics: [String],
  },
  { _id: false }
);

const courseSchema = new mongoose.Schema(
  {
    code: { type: String, unique: true, required: true },
    name: { type: String, required: true },
    description: String,

    // Used by the AI tutor's system prompt (existing chat feature) —
    // kept as-is so chat.js doesn't need to change.
    syllabusPoints: [String],
    commonMistakes: [String],
    exampleProblems: [String],

    // Richer structured syllabus for course-management UIs.
    modules: [moduleSchema],
    learningObjectives: [String],

    // Ownership + publication state.
    facultyId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    // Defaults to "published" so pre-existing courses that predate this
    // field (e.g. the auto-seeded DBMS/OS/PYTHON courses) keep showing up
    // for students. New courses are explicitly set to "draft" by the
    // create-course route unless a faculty/admin publishes them.
    status: { type: String, enum: ["draft", "published"], default: "published" },

    // Cover colour chosen by the teacher; empty means automatic.
    color: { type: String, match: /^(#[0-9a-f]{6})?$/i },

    semester: String,
    branch: String,
    year: Number,
  },
  { timestamps: true }
);

module.exports = mongoose.model("Course", courseSchema);

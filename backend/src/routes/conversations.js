const express = require("express");
const mongoose = require("mongoose");
const Course = require("../models/Course");
const canView = require("../utils/canViewCourse");
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const router = express.Router();

// A malformed id is just "not found", not a server error.
router.param("id", (req, res, next, id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(404).json({ error: "Conversation not found" });
  }
  next();
});

// POST /api/conversations
router.post("/", async (req, res) => {
  try {
    const { courseId, title } = req.body;
    const userId = req.userId;

    if (!courseId) {
      return res.status(400).json({ error: "courseId is required" });
    }

    const course = mongoose.Types.ObjectId.isValid(courseId) && (await Course.findById(courseId));
    if (!course || !canView(course, req)) {
      return res.status(404).json({ error: "Course not found" });
    }

    const conv = await Conversation.create({
      userId,
      courseId,
      title: title || "New chat",
    });

    res.json(conv);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

// GET /api/conversations
router.get("/", async (req, res) => {
  try {
    const userId = req.userId;
    const { courseId } = req.query;

    const query = { userId };
    if (courseId) {
      if (!mongoose.Types.ObjectId.isValid(courseId)) return res.json([]);
      query.courseId = courseId;
    }

    const conversations = await Conversation.find(query)
      .sort({ updatedAt: -1 })
      .limit(50);

    res.json(conversations);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

// GET /api/conversations/:id
router.get("/:id", async (req, res) => {
  try {
    const userId = req.userId;
    const conv = await Conversation.findOne({ _id: req.params.id, userId });
    if (!conv) {
      return res.status(404).json({ error: "Conversation not found" });
    }
    res.json(conv);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

// GET /api/conversations/:id/messages
router.get("/:id/messages", async (req, res) => {
  try {
    const userId = req.userId;
    const convId = req.params.id;

    const conv = await Conversation.findOne({ _id: convId, userId });
    if (!conv) {
      return res.status(404).json({ error: "Conversation not found" });
    }

    const messages = await Message.find({ conversationId: convId })
      .sort({ createdAt: -1 })
      .limit(200);

    res.json([...messages].reverse()); // newest 200, oldest first
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

// DELETE /api/conversations/:id
router.delete("/:id", async (req, res) => {
  try {
    const userId = req.userId;
    const convId = req.params.id;

    const deleted = await Conversation.deleteOne({ _id: convId, userId });
    if (deleted.deletedCount === 0) {
      return res.status(404).json({ error: "Conversation not found" });
    }

    await Message.deleteMany({ conversationId: convId });

    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Something went wrong" });
  }
});

module.exports = router;

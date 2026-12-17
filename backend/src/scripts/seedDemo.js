// Adds sample teachers, students and two courses for testing and demos.
// Usage (from the backend folder):  node src/scripts/seedDemo.js <password>
require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Course = require("../models/Course");

const people = [
  { name: "Demo Teacher One", email: "teacher1@example.com", role: "faculty" },
  { name: "Demo Teacher Two", email: "teacher2@example.com", role: "faculty" },
  ...[1, 2, 3, 4, 5].map((n) => ({
    name: `Demo Student ${n}`,
    email: `student${n}@example.com`,
    role: "student",
  })),
];

const courses = [
  {
    teacher: "teacher1@example.com",
    code: "CN",
    name: "Computer Networks",
    description: "Learn how data travels between computers, from cables to web pages.",
    learningObjectives: ["Explain the OSI and TCP/IP layers", "Calculate IP subnets", "Compare TCP and UDP"],
    modules: [
      { title: "Network Models", topics: ["OSI layers", "TCP/IP model", "Encapsulation"] },
      { title: "Network Layer", topics: ["IPv4 addressing", "Subnetting", "Routing"] },
      { title: "Transport Layer", topics: ["TCP", "UDP", "Congestion control"] },
    ],
    syllabusPoints: ["OSI and TCP/IP models", "IP addressing and subnetting", "Routing algorithms", "TCP, UDP and three-way handshake", "DNS and HTTP"],
    commonMistakes: ["Confusing a MAC address with an IP address", "Forgetting the network and broadcast addresses when counting hosts", "Thinking UDP guarantees delivery"],
    exampleProblems: ["Find the subnet mask for a network with 60 hosts", "Explain what happens when you open a website"],
  },
  {
    teacher: "teacher2@example.com",
    code: "DSA",
    name: "Data Structures",
    description: "Learn to organise data and pick the right structure for a problem.",
    learningObjectives: ["Implement stacks, queues and linked lists", "Analyse time complexity", "Choose a suitable data structure"],
    modules: [
      { title: "Linear Structures", topics: ["Arrays", "Linked lists", "Stacks", "Queues"] },
      { title: "Trees and Graphs", topics: ["Binary search trees", "Heaps", "BFS", "DFS"] },
      { title: "Searching and Sorting", topics: ["Binary search", "Merge sort", "Quick sort"] },
    ],
    syllabusPoints: ["Arrays and linked lists", "Stacks and queues", "Trees, heaps and graphs", "Searching and sorting", "Time and space complexity"],
    commonMistakes: ["Using binary search on unsorted data", "Losing the rest of a linked list while inserting a node", "Forgetting the base case in recursion"],
    exampleProblems: ["Reverse a linked list", "Check for balanced brackets using a stack"],
  },
];

async function main() {
  const password = process.argv[2] || "";
  if (password.length < 8) {
    console.error("Usage: node src/scripts/seedDemo.js <password of at least 8 characters>");
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGODB_URI);
  const passwordHash = await bcrypt.hash(password, 10);

  for (const person of people) {
    if (await User.findOne({ email: person.email })) {
      console.log("Already exists (not changed):", person.email);
    } else {
      await User.create({ ...person, passwordHash });
      console.log(`Added ${person.role}: ${person.email}`);
    }
  }

  for (const { teacher, ...course } of courses) {
    if (await Course.findOne({ code: course.code })) {
      console.log("Course already exists (not changed):", course.code);
      continue;
    }
    const owner = await User.findOne({ email: teacher });
    await Course.create({ ...course, facultyId: owner._id, status: "published" });
    console.log(`Added course ${course.code} for ${teacher}`);
  }

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});

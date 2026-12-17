// Shared default course data — used both by the manual seed script
// and by the auto-seed-on-boot logic in index.js, so there's one
// source of truth instead of two copies drifting apart.
module.exports = [
  {
    code: "DBMS",
    status: "published",
    name: "Database Management Systems",
    description: "Learn relational databases, SQL, normalization, and transactions.",
    syllabusPoints: [
      "Relational model and ER diagrams",
      "SQL: DDL, DML, queries",
      "Normalization (1NF, 2NF, 3NF, BCNF)",
      "Transactions and concurrency control",
    ],
    commonMistakes: [
      "Confusing primary key and candidate key",
      "Incorrect normalization (losing dependencies)",
      "Writing inefficient SQL queries (missing WHERE, joins)",
    ],
    exampleProblems: [
      "Convert an ER diagram to relational schema",
      "Normalize a given table to 3NF",
      "Write SQL queries for given business requirements",
    ],
  },
  {
    code: "OS",
    status: "published",
    name: "Operating Systems",
    description: "Understand processes, scheduling, memory management, and file systems.",
    syllabusPoints: [
      "Processes and threads",
      "CPU scheduling algorithms",
      "Memory management and paging",
      "Deadlocks and synchronization",
      "File systems",
    ],
    commonMistakes: [
      "Confusing preemptive and non-preemptive scheduling",
      "Miscalculating waiting/turnaround time",
      "Misunderstanding deadlock conditions",
    ],
    exampleProblems: [
      "Apply FCFS, SJF, Round Robin on a given set of processes",
      "Calculate page faults for a page reference string",
      "Check for deadlock using Banker's algorithm",
    ],
  },
  {
    code: "PYTHON",
    status: "published",
    name: "Python Programming",
    description: "Learn Python basics, data structures, functions, and OOP.",
    syllabusPoints: [
      "Syntax, variables, control flow",
      "Lists, tuples, dictionaries, sets",
      "Functions and modules",
      "File handling",
      "OOP in Python",
    ],
    commonMistakes: [
      "Mutating lists while iterating",
      "Confusing == and is",
      "Incorrect indentation and scope issues",
    ],
    exampleProblems: [
      "Write a function to count word frequencies",
      "Implement a class for a stack using lists",
      "Read a CSV and compute basic statistics",
    ],
  },
];

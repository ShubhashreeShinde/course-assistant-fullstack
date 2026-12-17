export const COVERS = [
  { name: "Blue", value: "#2b49d6" },
  { name: "Teal", value: "#0f766e" },
  { name: "Purple", value: "#7e3fb0" },
  { name: "Orange", value: "#b4471f" },
  { name: "Green", value: "#2f6b2f" },
  { name: "Pink", value: "#b0246a" },
  { name: "Red", value: "#b3261e" },
  { name: "Indigo", value: "#4338a8" },
  { name: "Sky", value: "#0369a1" },
  { name: "Brown", value: "#7c4a21" },
  { name: "Olive", value: "#5f6314" },
  { name: "Slate", value: "#3f4d63" },
];

// Fixed choices for the common codes, so they never share a colour by chance.
const BY_CODE = { DBMS: 1, OS: 0, PYTHON: 2, CN: 3, DSA: 5 };

// The colour the teacher picked, or a stable one based on the course code.
export function courseColor(course) {
  if (course?.color) return course.color;
  const code = (course?.code || "").toUpperCase();
  if (code in BY_CODE) return COVERS[BY_CODE[code]].value;
  let n = 0;
  for (const ch of code) n = (n * 31 + ch.charCodeAt(0)) % 9973;
  return COVERS[n % COVERS.length].value;
}

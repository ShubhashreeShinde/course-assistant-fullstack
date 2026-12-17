import { useState } from "react";

const KEY = "teacherGuideClosed";

function wasClosed() {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

// Open on the first visit; remembers if the teacher closes it.
export default function TeacherGuide() {
  const [open, setOpen] = useState(() => !wasClosed());

  function toggle(e) {
    const isOpen = e.currentTarget.open;
    setOpen(isOpen);
    try {
      localStorage.setItem(KEY, isOpen ? "0" : "1");
    } catch {
      /* storage unavailable: the guide just opens again next time */
    }
  }

  return (
    <details className="panel guide" open={open} onToggle={toggle}>
      <summary>How to add a course</summary>
      <ol>
        <li>Click <b>New course</b>.</li>
        <li>Pick a <b>Card colour</b> if you like.</li>
        <li>
          Enter a short, unique <b>Code</b> (for example CN) and the <b>Name</b> (Computer Networks).
          Add a one-line description so students know what it covers.
        </li>
        <li>
          Under <b>Learning objectives</b>, write one goal per line. Under <b>Modules</b>, click
          "Add module" for each unit and separate its topics with commas.
        </li>
        <li>
          Open <b>AI tutor context</b> and fill in syllabus points, common mistakes and example
          problems, one per line. The more specific these are, the better the answers.
          <div className="example">
            Syllabus point: TCP three-way handshake
            <br />
            Common mistake: Confusing TCP with UDP
            <br />
            Example problem: Find the subnet mask for a network with 60 hosts
          </div>
        </li>
        <li>
          Set <b>Status</b> to <b>Published</b>. A draft is hidden from students.
        </li>
        <li>Click <b>Create course</b>.</li>
        <li>
          Check it: go to <b>Courses</b>, start a chat in your course and ask a question a student
          might ask.
        </li>
      </ol>
      <p>
        To change a course later, click <b>Edit</b> and then <b>Save changes</b>.{" "}
        <b>Delete</b> removes it for good, and students can no longer continue their chats in it.
      </p>
    </details>
  );
}

import { useEffect, useState } from "react";
import client from "../api/client";
import TeacherGuide from "../components/TeacherGuide";
import { COVERS, courseColor } from "../course";

const emptyForm = {
  code: "",
  name: "",
  description: "",
  semester: "",
  branch: "",
  year: "",
  status: "draft",
  color: "",
  facultyId: "",
  learningObjectives: "", // one per line
  syllabusPoints: "", // one per line — used by the AI tutor prompt
  commonMistakes: "", // one per line
  exampleProblems: "", // one per line
  modules: [], // [{ title, topicsText }]
};

// Splits a textarea's contents into a clean array, one item per line.
function linesToArray(text) {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function arrayToLines(arr) {
  return (arr || []).join("\n");
}

export default function FacultyCourses({ user }) {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  async function loadCourses() {
    setLoading(true);
    try {
      const res = await client.get("/courses/mine");
      setCourses(res.data);
      setError("");
    } catch (err) {
      setError("Failed to load your courses");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCourses();
  }, []);

  function openCreateForm() {
    setEditingId(null);
    setForm(emptyForm);
    showForm();
  }

  function openEditForm(course) {
    setEditingId(course._id);
    setForm({
      code: course.code || "",
      name: course.name || "",
      description: course.description || "",
      semester: course.semester || "",
      branch: course.branch || "",
      year: course.year ?? "",
      status: course.status || "draft",
      color: course.color || "",
      facultyId:
        course.facultyId?._id || course.facultyId || "",
      learningObjectives: arrayToLines(course.learningObjectives),
      syllabusPoints: arrayToLines(course.syllabusPoints),
      commonMistakes: arrayToLines(course.commonMistakes),
      exampleProblems: arrayToLines(course.exampleProblems),
      modules: (course.modules || []).map((m) => ({
        title: m.title || "",
        topicsText: (m.topics || []).join(", "),
      })),
    });
    showForm();
  }

  function showForm() {
    setError("");
    setFormOpen(true);
    document.querySelector(".app-main")?.scrollTo(0, 0);
  }

  function closeForm() {
    setFormOpen(false);
    setEditingId(null);
    setForm(emptyForm);
  }

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function addModule() {
    setForm((prev) => ({
      ...prev,
      modules: [...prev.modules, { title: "", topicsText: "" }],
    }));
  }

  function updateModule(index, key, value) {
    setForm((prev) => {
      const modules = [...prev.modules];
      modules[index] = { ...modules[index], [key]: value };
      return { ...prev, modules };
    });
  }

  function removeModule(index) {
    setForm((prev) => ({
      ...prev,
      modules: prev.modules.filter((_, i) => i !== index),
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.code.trim() || !form.name.trim()) {
      setError("Course code and name are required");
      return;
    }

    setSaving(true);
    setError("");

    const payload = {
      code: form.code.trim(),
      name: form.name.trim(),
      description: form.description,
      semester: form.semester,
      branch: form.branch,
      year: form.year ? Number(form.year) : undefined,
      status: form.status,
      color: form.color,
      facultyId: form.facultyId.trim() || undefined,
      learningObjectives: linesToArray(form.learningObjectives),
      syllabusPoints: linesToArray(form.syllabusPoints),
      commonMistakes: linesToArray(form.commonMistakes),
      exampleProblems: linesToArray(form.exampleProblems),
      modules: form.modules
        .filter((m) => m.title.trim())
        .map((m) => ({
          title: m.title.trim(),
          topics: m.topicsText
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
        })),
    };

    try {
      if (editingId) {
        await client.put(`/courses/${editingId}`, payload);
      } else {
        await client.post("/courses", payload);
      }
      closeForm();
      await loadCourses();
    } catch (err) {
      setError(err.response?.data?.error || "Failed to save course");
      console.error(err);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(course) {
    if (!window.confirm(`Delete "${course.name}"? This can't be undone.`)) return;
    try {
      await client.delete(`/courses/${course._id}`);
      await loadCourses();
    } catch (err) {
      alert(err.response?.data?.error || "Failed to delete course");
      console.error(err);
    }
  }

  if (loading) return <p className="page muted">Loading…</p>;

  return (
    <div className="page manage">
      <div className="toolbar">
        <h1>{user?.role === "admin" ? "Manage courses" : "My courses"}</h1>
        {!formOpen && <button className="btn primary" onClick={openCreateForm}>New course</button>}
      </div>

      {error && <div className="notice" role="alert">{error}</div>}

      {!formOpen && <TeacherGuide />}

      {formOpen && (
        <form
          onSubmit={handleSubmit} className="panel">
          <h2 style={{ marginTop: 0 }}>{editingId ? "Edit course" : "New course"}</h2>

          <div className="row">
            <div style={{ flex: 1 }}>
              <label className="field">Code</label>
              <input
                value={form.code}
                onChange={(e) => updateField("code", e.target.value)}
                className="input"
                required
              />
            </div>
            <div style={{ flex: 2 }}>
              <label className="field">Name</label>
              <input
                value={form.name}
                onChange={(e) => updateField("name", e.target.value)}
                className="input"
                required
              />
            </div>
          </div>

          <label className="field">Description</label>
          <textarea
            value={form.description}
            onChange={(e) => updateField("description", e.target.value)}
            className="input"
          />

          <div className="row">
            <div style={{ flex: 1 }}>
              <label className="field">Branch</label>
              <input
                value={form.branch}
                onChange={(e) => updateField("branch", e.target.value)}
                className="input"
              />
            </div>
            <div style={{ flex: 1 }}>
              <label className="field">Semester</label>
              <input
                value={form.semester}
                onChange={(e) => updateField("semester", e.target.value)}
                className="input"
              />
            </div>
            <div style={{ flex: 1 }}>
              <label className="field">Year</label>
              <input
                type="number"
                value={form.year}
                onChange={(e) => updateField("year", e.target.value)}
                className="input"
              />
            </div>
          </div>

          <label className="field">Status</label>
          <select
            value={form.status}
            onChange={(e) => updateField("status", e.target.value)}
            className="input"
          >
            <option value="draft">Draft (hidden from students)</option>
            <option value="published">Published</option>
          </select>

          <fieldset className="swatches">
            <legend>Card colour</legend>
            <label>
              <input type="radio" name="color" checked={!form.color} onChange={() => updateField("color", "")} />
              Automatic
            </label>
            {COVERS.map((c) => (
              <label key={c.value} title={c.name}>
                <input type="radio" name="color" aria-label={c.name} checked={form.color === c.value}
                  onChange={() => updateField("color", c.value)} />
                <span style={{ background: c.value }} />
              </label>
            ))}
          </fieldset>

          {user?.role === "admin" && (
            <>
              <label className="field">
                Faculty user ID (leave blank to keep current owner)
              </label>
              <input
                value={form.facultyId}
                onChange={(e) => updateField("facultyId", e.target.value)}
                placeholder="e.g. 64f1a2b3c4d5e6f7a8b9c0d1"
                className="input"
              />
              <p style={{ fontSize: 12, color: "#888", marginTop: 2 }}>
                Paste a User's MongoDB _id to assign this course to them. A
                proper faculty picker (by name/email) is planned for a later
                phase.
              </p>
            </>
          )}

          <label className="field">Learning objectives (one per line)</label>
          <textarea
            value={form.learningObjectives}
            onChange={(e) => updateField("learningObjectives", e.target.value)}
            className="input"
          />

          <h3 style={{ marginBottom: 4 }}>Modules</h3>
          {form.modules.map((m, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                gap: 8,
                marginBottom: 8,
                alignItems: "flex-start",
              }}
            >
              <input
                placeholder="Module title"
                value={m.title}
                onChange={(e) => updateModule(i, "title", e.target.value)}
                className="input" style={{ flex: 1 }}
              />
              <input
                placeholder="Topics, comma separated"
                value={m.topicsText}
                onChange={(e) => updateModule(i, "topicsText", e.target.value)}
                className="input" style={{ flex: 2 }}
              />
              <button type="button" className="btn small danger" onClick={() => removeModule(i)}>
                Remove
              </button>
            </div>
          ))}
          <button type="button" className="btn small" onClick={addModule} style={{ marginBottom: 16 }}>
            + Add module
          </button>

          <details style={{ marginBottom: 16 }}>
            <summary style={{ cursor: "pointer", marginBottom: 8 }}>
              AI tutor context (used to answer student questions)
            </summary>

            <label className="field">Syllabus points (one per line)</label>
            <textarea
              value={form.syllabusPoints}
              onChange={(e) => updateField("syllabusPoints", e.target.value)}
              className="input"
            />

            <label className="field">Common student mistakes (one per line)</label>
            <textarea
              value={form.commonMistakes}
              onChange={(e) => updateField("commonMistakes", e.target.value)}
              className="input"
            />

            <label className="field">Example problems (one per line)</label>
            <textarea
              value={form.exampleProblems}
              onChange={(e) => updateField("exampleProblems", e.target.value)}
              className="input"
            />
          </details>

          <div style={{ display: "flex", gap: 8 }}>
            <button type="submit" className="btn primary" disabled={saving}>
              {saving ? "Saving..." : editingId ? "Save changes" : "Create course"}
            </button>
            <button type="button" className="btn" onClick={closeForm} disabled={saving}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {courses.length === 0 && !formOpen && <p>You don't have any courses yet.</p>}

      {!formOpen && courses.map((course) => (
        <div key={course._id} className="panel managed" style={{ "--course": courseColor(course) }}>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <h3 style={{ margin: 0 }}>
              {course.name} ({course.code})
            </h3>
            <span className={`badge ${course.status}`}>
              {course.status}
            </span>
          </div>
          <p style={{ color: "#555" }}>{course.description}</p>
          {(course.branch || course.semester || course.year) && (
            <p style={{ fontSize: 13, color: "#888" }}>
              {[course.branch, course.semester, course.year].filter(Boolean).join(" · ")}
            </p>
          )}
          {user?.role === "admin" && (
            <p style={{ fontSize: 12, color: "#aaa" }}>
              Faculty: {course.facultyId || "unassigned"}
            </p>
          )}
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn small" onClick={() => openEditForm(course)}>Edit</button>
            <button className="btn small danger" onClick={() => handleDelete(course)}>Delete</button>
          </div>
        </div>
      ))}
    </div>
  );
}

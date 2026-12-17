import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import client from "../api/client";
import { getStoredUser } from "../api/auth";
import { courseColor } from "../course";
import ChatList from "../components/ChatList";

export default function Dashboard() {
  const [courses, setCourses] = useState([]);
  const [chats, setChats] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [creating, setCreating] = useState("");
  const [attempt, setAttempt] = useState(0);
  const navigate = useNavigate();
  const firstName = getStoredUser()?.name?.split(" ")[0];

  useEffect(() => {
    setLoading(true);
    setError("");
    Promise.all([client.get("/courses"), client.get("/conversations")])
      .then(([c, v]) => {
        setCourses(c.data);
        setChats(v.data);
      })
      .catch((err) => setError(err.response?.data?.error || "Couldn't load your courses."))
      .finally(() => setLoading(false));
  }, [attempt]);

  async function startChat(courseId) {
    setCreating(courseId);
    setError("");
    try {
      const res = await client.post("/conversations", { courseId });
      navigate(`/chat/${res.data._id}`);
    } catch (err) {
      setError(err.response?.data?.error || "Couldn't start a chat. Please try again.");
      setCreating("");
    }
  }

  async function deleteChat(chat) {
    if (!window.confirm(`Delete "${chat.title}"? This can't be undone.`)) return;
    try {
      await client.delete(`/conversations/${chat._id}`);
      setChats((prev) => prev.filter((c) => c._id !== chat._id));
    } catch (err) {
      setError(err.response?.data?.error || "Couldn't delete the chat.");
    }
  }

  const needle = query.trim().toLowerCase();
  const shown = courses.filter((c) =>
    `${c.name} ${c.code} ${c.description}`.toLowerCase().includes(needle)
  );

  return (
    <div className="page">
      <div className="toolbar">
        <h1 className="hello">
          {firstName ? `Hi ${firstName}, what` : "What"} are you studying today?
        </h1>
        <input
          className="input"
          type="search"
          placeholder="Search courses"
          aria-label="Search courses"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {error && (
        <div className="notice" role="alert">
          {error}{" "}
          <button className="btn small" onClick={() => setAttempt((n) => n + 1)}>Reload</button>
        </div>
      )}

      <div className="dash">
        <div className="shelf">
          {loading && [1, 2, 3].map((n) => <div key={n} className="skeleton" />)}
          {!loading && !shown.length && (
            <p className="muted">{needle ? "No course matches your search." : "No courses available yet."}</p>
          )}
          {!loading &&
            shown.map((course) => (
              <article key={course._id} className="book" style={{ "--course": courseColor(course) }}>
                <div className="book-cover">{course.code}</div>
                <div className="book-body">
                  <h3>{course.name}</h3>
                  <p>{course.description}</p>
                  <button className="btn primary" disabled={!!creating} onClick={() => startChat(course._id)}>
                    {creating === course._id ? "Opening…" : "Start a chat"}
                  </button>
                </div>
              </article>
            ))}
        </div>

        <aside className="panel">
          <h2>Recent chats</h2>
          {!loading && <ChatList chats={chats.slice(0, 12)} courses={courses} onDelete={deleteChat} />}
        </aside>
      </div>
    </div>
  );
}

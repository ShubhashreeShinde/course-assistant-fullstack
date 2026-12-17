import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import client from "../api/client";
import { courseColor } from "../course";
import ChatList from "../components/ChatList";

function suggestionsFor(course) {
  const topic = course?.syllabusPoints?.[0] || course?.modules?.[0]?.title;
  const mistake = course?.commonMistakes?.[0];
  const problem = course?.exampleProblems?.[0];
  return [
    topic && `Explain this topic with an example: ${topic}`,
    mistake && `Help me avoid this mistake: ${mistake}`,
    problem && `Walk me through this problem: ${problem}`,
    course && `Quiz me with 3 questions on ${course.name}`,
  ].filter(Boolean);
}

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      className="copy"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {
          setCopied(false);
        }
      }}
    >
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

export default function ChatPage() {
  const { id } = useParams(); // conversationId
  const [conversation, setConversation] = useState(null);
  const [course, setCourse] = useState(null);
  const [courses, setCourses] = useState([]);
  const [chats, setChats] = useState([]);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [sendingIds, setSendingIds] = useState({});
  const [error, setError] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const endRef = useRef(null);
  const boxRef = useRef(null);
  // The chat on screen, so a slow reply never lands in a different one.
  const activeIdRef = useRef(id);
  const sending = !!sendingIds[id];

  function refreshChats() {
    client.get("/conversations").then((r) => setChats(r.data)).catch(() => {});
  }

  useEffect(() => {
    client.get("/courses").then((r) => setCourses(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    activeIdRef.current = id;
    let stale = false;
    setLoading(true);
    setError("");
    setInput("");
    setCourse(null);
    setMenuOpen(false);
    refreshChats();

    Promise.all([client.get(`/conversations/${id}`), client.get(`/conversations/${id}/messages`)])
      .then(([conv, msgs]) => {
        if (stale) return;
        setConversation(conv.data);
        setMessages(msgs.data);
        client
          .get(`/courses/${conv.data.courseId}`)
          .then((r) => !stale && setCourse(r.data))
          .catch(() => {});
      })
      .catch((err) => {
        if (stale) return;
        setConversation(null);
        setError(err.response?.data?.error || "Couldn't load this chat.");
      })
      .finally(() => !stale && setLoading(false));

    return () => {
      stale = true;
    };
  }, [id]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, sending, loading]);

  // Grow the question box with its content.
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    box.style.height = "auto";
    box.style.height = `${box.scrollHeight + 2}px`;
  }, [input, loading]);

  async function send(question) {
    const text = question.trim();
    if (!text || sending) return;

    const targetId = id;
    const tempId = `temp-${Date.now()}`;
    const userMsg = { _id: tempId, role: "user", content: text };
    setInput("");
    setError("");
    setSendingIds((prev) => ({ ...prev, [targetId]: true }));
    setMessages((prev) => [...prev, userMsg]);

    try {
      const res = await client.post("/chat", { conversationId: targetId, message: text });
      refreshChats();
      if (activeIdRef.current !== targetId) return;

      const answer = { _id: `${tempId}-answer`, ...res.data.message };
      // If you left and came back while waiting, the question isn't listed yet.
      setMessages((prev) => [...prev, ...(prev.some((m) => m._id === tempId) ? [] : [userMsg]), answer]);
      if (res.data.title) {
        setConversation((prev) => (prev ? { ...prev, title: res.data.title } : prev));
      }
    } catch (err) {
      if (activeIdRef.current !== targetId) return;
      setError(err.response?.data?.error || "No reply from the server. Check your connection and try again.");
      setMessages((prev) => prev.filter((m) => m._id !== tempId));
      setInput(text);
    } finally {
      setSendingIds((prev) => ({ ...prev, [targetId]: false }));
    }
  }

  async function newChat() {
    try {
      const res = await client.post("/conversations", { courseId: conversation.courseId });
      navigate(`/chat/${res.data._id}`);
    } catch (err) {
      setError(err.response?.data?.error || "Couldn't start a chat.");
    }
  }

  async function deleteChat(chat) {
    if (!window.confirm(`Delete "${chat.title}"? This can't be undone.`)) return;
    try {
      await client.delete(`/conversations/${chat._id}`);
      if (chat._id === id) navigate("/dashboard");
      else refreshChats();
    } catch (err) {
      setError(err.response?.data?.error || "Couldn't delete the chat.");
    }
  }

  const ready = !loading && conversation;

  return (
    <div className="chat" style={{ "--course": courseColor(course) }}>
      <button className={`scrim ${menuOpen ? "open" : ""}`} aria-label="Close chat list" onClick={() => setMenuOpen(false)} />
      <aside className={`sidebar ${menuOpen ? "open" : ""}`}>
        <button className="btn primary block" disabled={!ready || !course} onClick={newChat}>
          New chat
        </button>
        <ChatList chats={chats} courses={courses} activeId={id} onDelete={deleteChat} onOpen={() => setMenuOpen(false)} />
      </aside>

      <section className="thread-wrap">
        <header className="thread-head">
          <button className="btn small menu-btn" onClick={() => setMenuOpen(true)}>Chats</button>
          <div style={{ minWidth: 0 }}>
            <h1>{ready ? conversation.title : "Chat"}</h1>
            <small className="muted">{course?.name}</small>
          </div>
        </header>

        <div className="thread">
          <div className="column">
            {loading && <p className="muted">Loading your chat…</p>}

            {ready && !messages.length && !sending && (
              <div className="empty">
                <h2>What would you like to understand?</h2>
                <p className="muted">Type a question, or pick one to begin.</p>
                <div className="suggestions">
                  {suggestionsFor(course).map((s) => (
                    <button key={s} className="btn" onClick={() => send(s)}>{s}</button>
                  ))}
                </div>
              </div>
            )}

            {ready &&
              messages.map((m) => (
                <div key={m._id} className={`msg ${m.role}`}>
                  <div className="bubble">
                    {m.role === "assistant" ? (
                      <>
                        <div className="md-content">
                          <ReactMarkdown remarkPlugins={[remarkGfm]} disallowedElements={["img"]}>{m.content}</ReactMarkdown>
                        </div>
                        <CopyButton text={m.content} />
                      </>
                    ) : (
                      m.content
                    )}
                  </div>
                </div>
              ))}

            {ready && sending && (
              <div className="msg assistant" role="status" aria-label="The tutor is writing">
                <div className="bubble typing"><i /><i /><i /></div>
              </div>
            )}
            <div ref={endRef} />
          </div>
        </div>

        <div className="composer">
          <div className="column">
            {error && <div className="notice" role="alert">{error}</div>}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send(input);
              }}
            >
              <textarea
                ref={boxRef}
                className="input"
                rows={1}
                maxLength={4000}
                placeholder="Ask a question"
                aria-label="Your question"
                value={input}
                disabled={!ready}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    send(input);
                  }
                }}
              />
              <button className="btn primary" type="submit" disabled={!ready || sending || !input.trim()}>
                Send
              </button>
            </form>
            <p className="hint">
              Enter sends, Shift+Enter adds a line. Answers can be wrong, so check important points.
              {input.length > 3500 && ` ${4000 - input.length} characters left.`}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

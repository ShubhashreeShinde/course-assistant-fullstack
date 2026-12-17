import { Link } from "react-router-dom";
import { courseColor } from "../course";

export default function ChatList({ chats, courses, activeId, onDelete, onOpen }) {
  if (!chats.length) return <p className="muted">No chats yet. Start one from a course.</p>;
  return (
    <ul className="chat-list">
      {chats.map((chat) => {
        const course = courses.find((c) => c._id === chat.courseId);
        return (
          <li key={chat._id} className={chat._id === activeId ? "active" : ""}>
            <Link to={`/chat/${chat._id}`} onClick={onOpen}>
              <span className="dot" style={{ "--course": courseColor(course) }} />
              <span style={{ minWidth: 0 }}>
                <span className="title">{chat.title || "Untitled"}</span>
                <small>
                  {course?.code || "Course"}, {new Date(chat.updatedAt).toLocaleDateString()}
                </small>
              </span>
            </Link>
            <button
              className="icon-btn"
              aria-label={`Delete chat: ${chat.title}`}
              title="Delete chat"
              onClick={() => onDelete(chat)}
            >
              ×
            </button>
          </li>
        );
      })}
    </ul>
  );
}

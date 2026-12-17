import { Link, NavLink, useNavigate } from "react-router-dom";

export default function Navbar({ user, onLogout }) {
  const navigate = useNavigate();

  function handleLogout() {
    onLogout?.();
    navigate("/login");
  }

  if (!user) return null;

  const isFaculty = user.role === "faculty" || user.role === "admin";

  return (
    <nav className="nav">
      <Link to="/dashboard" className="brand">
        <span>CA</span>
        <b className="brand-text">Course Assistant</b>
      </Link>
      <NavLink to="/dashboard">Courses</NavLink>
      {isFaculty && (
        <NavLink to="/faculty/courses">{user.role === "admin" ? "Manage courses" : "My courses"}</NavLink>
      )}
      {user.role === "admin" && <NavLink to="/admin/users">Users</NavLink>}
      <span className="spacer" />
      <Link to="/account" className="avatar" title="Your account" aria-label="Your account">
        {user.name?.[0]?.toUpperCase() || "?"}
      </Link>
      <span className="who">{user.name}</span>
      <button className="btn small" onClick={handleLogout}>Log out</button>
    </nav>
  );
}

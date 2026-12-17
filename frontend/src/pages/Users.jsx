import { useEffect, useState } from "react";
import client from "../api/client";

export default function Users({ user: me }) {
  const [users, setUsers] = useState([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [temp, setTemp] = useState(null);
  const [loading, setLoading] = useState(true);
  const fail = (err) => setError(err.response?.data?.error || "That didn't work. Please try again.");

  useEffect(() => {
    client.get("/admin/users").then((r) => setUsers(r.data)).catch(fail).finally(() => setLoading(false));
  }, []);

  async function update(u, change, question) {
    if (!window.confirm(question)) return;
    setError("");
    try {
      const res = await client.patch(`/admin/users/${u.id}`, change);
      setUsers((prev) => prev.map((x) => (x.id === u.id ? res.data : x)));
    } catch (err) {
      fail(err);
    }
  }

  async function reset(u) {
    if (!window.confirm(`Reset the password for ${u.email}? They will be logged out.`)) return;
    setError("");
    try {
      const res = await client.post(`/admin/users/${u.id}/reset-password`);
      setTemp({ email: u.email, password: res.data.temporaryPassword });
    } catch (err) {
      fail(err);
    }
  }

  const needle = query.trim().toLowerCase();
  const shown = users.filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(needle));

  return (
    <div className="page manage">
      <div className="toolbar">
        <h1>Users</h1>
        <input className="input" type="search" placeholder="Search name or email" aria-label="Search users"
          value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      {error && <div className="notice" role="alert">{error}</div>}
      {temp && (
        <div className="panel" role="status">
          Temporary password for <b>{temp.email}</b>: <code>{temp.password}</code>
          <p className="muted">It is shown only now. Give it to them privately and ask them to change it.</p>
          <button className="btn small" onClick={() => setTemp(null)}>Done</button>
        </div>
      )}
      {loading && <p className="muted">Loading…</p>}
      {shown.map((u) => (
        <div key={u.id} className="panel user-row">
          <div className="who-info">
            <b>{u.name}</b> {u.blocked && <span className="badge">Blocked</span>}
            <div className="muted">{u.email}</div>
          </div>
          {u.id === me.id ? (
            <span className="muted">You ({u.role})</span>
          ) : (
            <>
              <select className="input" aria-label={`Role for ${u.email}`} value={u.role}
                onChange={(e) => update(u, { role: e.target.value }, `Make ${u.email} ${e.target.value}?`)}>
                <option value="student">Student</option>
                <option value="faculty">Teacher</option>
                <option value="admin">Admin</option>
              </select>
              <button className="btn small" onClick={() => reset(u)}>Reset password</button>
              <button className="btn small danger"
                onClick={() => update(u, { blocked: !u.blocked }, `${u.blocked ? "Unblock" : "Block"} ${u.email}?`)}>
                {u.blocked ? "Unblock" : "Block"}
              </button>
            </>
          )}
        </div>
      ))}
    </div>
  );
}

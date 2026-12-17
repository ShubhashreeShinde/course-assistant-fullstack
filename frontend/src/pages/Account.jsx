import { useState } from "react";
import { Link } from "react-router-dom";
import client from "../api/client";
import { setAuth } from "../api/auth";

export default function Account({ user }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [message, setMessage] = useState(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const res = await client.post("/auth/password", { currentPassword: current, newPassword: next });
      setAuth(res.data.token, res.data.user);
      setCurrent("");
      setNext("");
      setMessage({ ok: true, text: "Password changed." });
    } catch (err) {
      setMessage({ text: err.response?.data?.error || "Couldn't change the password." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="page manage">
      <h1>Your account</h1>
      <p className="muted">{user.name}, {user.email}</p>
      <form className="panel" onSubmit={handleSubmit}>
        <h2>Change password</h2>
        {message && <div className={message.ok ? "notice ok" : "notice"} role="status">{message.text}</div>}
        <label className="field">
          Current password
          <input className="input" type="password" autoComplete="current-password" required
            value={current} onChange={(e) => setCurrent(e.target.value)} />
        </label>
        <label className="field">
          New password (at least 8 characters)
          <input className="input" type="password" autoComplete="new-password" minLength={8} required
            value={next} onChange={(e) => setNext(e.target.value)} />
        </label>
        <p><button className="btn primary" disabled={saving}>{saving ? "Saving…" : "Change password"}</button></p>
      </form>
      <Link to="/privacy">Privacy notice</Link>
    </div>
  );
}

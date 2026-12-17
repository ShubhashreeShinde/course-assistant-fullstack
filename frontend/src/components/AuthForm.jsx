import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import client from "../api/client";
import { setAuth } from "../api/auth";

export default function AuthForm({ isNew, onAuth }) {
  const [form, setForm] = useState({ name: "", email: "", password: "", code: "" });
  const [codeRequired, setCodeRequired] = useState(false);
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  useEffect(() => {
    if (!isNew) return;
    client.get("/auth/config").then((r) => setCodeRequired(r.data.codeRequired)).catch(() => {});
  }, [isNew]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const body = isNew ? form : { email: form.email, password: form.password };
      const res = await client.post(isNew ? "/auth/register" : "/auth/login", body);
      setAuth(res.data.token, res.data.user);
      onAuth?.(res.data.user);
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.error || "Couldn't reach the server. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="auth">
      <div className="auth-side">
        <h2>Stuck on a topic? Ask your course tutor.</h2>
        <p>Pick a course, ask in your own words, and get an explanation that follows your syllabus.</p>
      </div>
      <div className="auth-form">
        <form onSubmit={handleSubmit}>
          <h1>{isNew ? "Create your account" : "Log in"}</h1>
          {error && <div className="notice" role="alert">{error}</div>}
          {isNew && (
            <label className="field">
              Name
              <input className="input" autoComplete="name" value={form.name} onChange={set("name")} required />
            </label>
          )}
          {isNew && codeRequired && (
            <label className="field">
              Sign-up code
              <input className="input" value={form.code} onChange={set("code")} required />
            </label>
          )}
          <label className="field">
            Email
            <input className="input" type="email" autoComplete="email" value={form.email} onChange={set("email")} required />
          </label>
          <label className="field">
            Password
            <input
              className="input"
              type={show ? "text" : "password"}
              autoComplete={isNew ? "new-password" : "current-password"}
              value={form.password}
              onChange={set("password")}
              minLength={isNew ? 8 : undefined}
              required
            />
          </label>
          <label className="check">
            <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />
            Show password
          </label>
          {isNew && (
            <label className="check">
              <input type="checkbox" required />
              <span>I have read the <Link to="/privacy" target="_blank">privacy notice</Link></span>
            </label>
          )}
          {!isNew && <p className="muted">Forgot your password? Ask the site admin to reset it.</p>}
          <button className="btn primary block" disabled={loading}>
            {loading ? "Please wait…" : isNew ? "Create account" : "Log in"}
          </button>
          <p>
            {isNew ? "Already have an account? " : "New here? "}
            <Link to={isNew ? "/login" : "/register"}>{isNew ? "Log in" : "Create an account"}</Link>
          </p>
        </form>
      </div>
    </div>
  );
}

import { useState } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Navbar from "./components/Navbar";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import ChatPage from "./pages/ChatPage";
import FacultyCourses from "./pages/FacultyCourses";
import AdminCourses from "./pages/AdminCourses";
import Users from "./pages/Users";
import Account from "./pages/Account";
import Privacy from "./pages/Privacy";
import { getStoredUser, clearAuth } from "./api/auth";

function App() {
  // Real React state, seeded from localStorage on first render.
  // Login/Register/Navbar update this directly so route guards react
  // immediately instead of waiting on a stale closure.
  const [user, setUser] = useState(getStoredUser());
  const isAuthenticated = !!user;
  const isFaculty = user?.role === "faculty" || user?.role === "admin";
  const isAdmin = user?.role === "admin";

  function handleAuth(loggedInUser) {
    setUser(loggedInUser);
  }

  function handleLogout() {
    clearAuth();
    setUser(null);
  }

  return (
    <div className="app">
      <Navbar user={user} onLogout={handleLogout} />
      <div className="app-main">
        <Routes>
          <Route
            path="/login"
            element={
              isAuthenticated ? <Navigate to="/dashboard" /> : <Login onAuth={handleAuth} />
            }
          />
          <Route
            path="/register"
            element={
              isAuthenticated ? <Navigate to="/dashboard" /> : <Register onAuth={handleAuth} />
            }
          />
          <Route
            path="/dashboard"
            element={isAuthenticated ? <Dashboard /> : <Navigate to="/login" />}
          />
          <Route
            path="/chat/:id"
            element={isAuthenticated ? <ChatPage /> : <Navigate to="/login" />}
          />
          <Route
            path="/faculty/courses"
            element={
              !isAuthenticated ? (
                <Navigate to="/login" />
              ) : isFaculty ? (
                <FacultyCourses user={user} />
              ) : (
                <Navigate to="/dashboard" />
              )
            }
          />
          <Route
            path="/admin/courses"
            element={
              !isAuthenticated ? (
                <Navigate to="/login" />
              ) : isAdmin ? (
                <AdminCourses user={user} />
              ) : (
                <Navigate to="/dashboard" />
              )
            }
          />
          <Route path="/privacy" element={<Privacy />} />
          <Route
            path="/account"
            element={isAuthenticated ? <Account user={user} /> : <Navigate to="/login" />}
          />
          <Route
            path="/admin/users"
            element={isAdmin ? <Users user={user} /> : <Navigate to="/dashboard" />}
          />
          <Route path="/" element={<Navigate to="/dashboard" />} />
          <Route path="*" element={<Navigate to="/dashboard" />} />
        </Routes>
      </div>
    </div>
  );
}

export default App;

import { Link } from "react-router-dom";

export default function Privacy() {
  return (
    <div className="page manage">
      <h1>Privacy notice</h1>
      <div className="panel">
        <h2>What this site saves</h2>
        <p>Your name, email, role and chats. Your password is stored only in scrambled (hashed) form.</p>
        <p>
          To limit repeated login and sign-up attempts, your IP address (your internet connection's
          address) is also recorded for a short time.
        </p>
        <h2>What stays in your browser</h2>
        <p>
          Your login, name, email and role are kept in this browser until you log out. On a shared
          computer, always log out.
        </p>
        <h2>Who sees your questions</h2>
        <p>
          To answer you, your question and recent messages in that chat are sent to Groq, an outside AI
          service. The people who run this site can read saved chats in the database.
        </p>
        <h2>Other services that handle your data</h2>
        <p>
          The database is stored with MongoDB Atlas, and the website runs on Vercel, which may keep
          its own server logs, including IP addresses.
        </p>
        <h2>What to keep out of chats</h2>
        <p>Passwords, phone numbers, addresses, ID numbers, health details and other private information.</p>
        <h2>Deleting your information</h2>
        <p>You can delete any chat. To delete your whole account, ask the person who runs this site.</p>
        <h2>AI answers</h2>
        <p>They can be wrong. Check anything important with your teacher or textbook.</p>
      </div>
      <Link to="/">Go back</Link>
    </div>
  );
}

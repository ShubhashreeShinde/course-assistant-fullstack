import AuthForm from "../components/AuthForm";

export default function Register({ onAuth }) {
  return <AuthForm isNew onAuth={onAuth} />;
}

import { type FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../lib/apiClient";
import { ErrorBanner, PrimaryButton, Spinner } from "../components/common/UI";

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setLoading(true);
    try {
      await register(name, email, password);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[calc(100vh-64px)] flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-md glass-panel rounded-2xl p-8">
        <h1 className="font-display text-4xl text-primary tracking-wide text-center">CineReserve</h1>
        <p className="text-center text-on-surface-variant text-sm mt-2 mb-8">Create your account.</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label="Full Name" id="name" value={name} onChange={setName} placeholder="Jane Doe" type="text" />
          <Field
            label="Email Address"
            id="email"
            value={email}
            onChange={setEmail}
            placeholder="jane@example.com"
            type="email"
          />
          <Field
            label="Password"
            id="password"
            value={password}
            onChange={setPassword}
            placeholder="At least 8 characters"
            type="password"
          />
          <Field
            label="Confirm Password"
            id="confirmPassword"
            value={confirmPassword}
            onChange={setConfirmPassword}
            placeholder="Re-enter password"
            type="password"
          />

          {error && <ErrorBanner message={error} />}

          <PrimaryButton type="submit" disabled={loading} className="w-full flex items-center justify-center gap-2">
            {loading ? <Spinner /> : "Create account"}
          </PrimaryButton>
        </form>

        <p className="text-center text-sm text-on-surface-variant mt-6">
          Already have an account?{" "}
          <Link to="/login" className="text-primary font-semibold hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}

function Field({
  label,
  id,
  value,
  onChange,
  placeholder,
  type,
}: {
  label: string;
  id: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  type: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-on-surface mb-1.5">
        {label}
      </label>
      <input
        id={id}
        type={type}
        required
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-4 py-3 rounded-lg bg-surface-container border border-hairline text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
      />
    </div>
  );
}

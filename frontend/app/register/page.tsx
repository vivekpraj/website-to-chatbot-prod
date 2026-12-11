"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { API_BASE_URL } from "@/lib/constants";
import { removeToken } from "@/lib/auth";
import { Eye, EyeOff, CheckCircle } from "lucide-react";
import Link from "next/link";

const C = {
  bg: '#0c0e0c',
  surface: '#161918',
  hairline: 'rgba(234,235,234,0.08)',
  text: '#eaebea',
  muted: 'rgba(234,235,234,0.45)',
  red: '#d8323c',
  redDim: 'rgba(216,50,60,0.12)',
};

export default function RegisterPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function validate(): string | null {
    if (!name.trim()) return "Full name is required";
    if (name.trim().length < 2) return "Name must be at least 2 characters";
    if (!email.trim()) return "Email is required";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Enter a valid email address";
    if (!password) return "Password is required";
    if (password.length < 8) return "Password must be at least 8 characters";
    return null;
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    const validationError = validate();
    if (validationError) { setError(validationError); return; }
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, name, password }),
      });

      const data = await res.json();
      if (!res.ok) { setError(data.detail || "Registration failed"); return; }

      removeToken();
      setSuccess("Account created! Redirecting to login…");
      setEmail(""); setName(""); setPassword("");
      setTimeout(() => router.push("/login"), 2000);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const inputStyle = {
    width: '100%',
    background: C.bg,
    border: `1px solid ${C.hairline}`,
    borderRadius: '10px',
    padding: '12px 16px',
    color: C.text,
    fontSize: '14px',
    outline: 'none',
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12" style={{ background: C.bg, color: C.text }}>
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <Link href="/" className="inline-block mb-6 text-xl font-bold" style={{ letterSpacing: '-0.02em' }}>
            <span style={{ color: C.text }}>Custom</span><span style={{ color: C.red }}>Bot</span>
          </Link>
          <h1 className="text-2xl font-bold mb-1" style={{ color: C.text }}>Create your account</h1>
          <p className="text-sm" style={{ color: C.muted }}>Free to start. No credit card needed.</p>
        </div>

        <div className="rounded-2xl p-8" style={{ background: C.surface, border: `1px solid ${C.hairline}` }}>
          {error && (
            <div className="px-4 py-3 rounded-xl mb-5 text-sm" style={{ background: C.redDim, border: `1px solid rgba(216,50,60,0.25)`, color: C.red }}>
              {error}
            </div>
          )}
          {success && (
            <div className="flex items-center gap-2 px-4 py-3 rounded-xl mb-5 text-sm" style={{ background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.2)', color: '#4ade80' }}>
              <CheckCircle className="w-4 h-4 shrink-0" />
              {success}
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-4" noValidate>
            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: C.muted }}>Full Name</label>
              <input
                type="text"
                placeholder="Your name"
                style={inputStyle}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: C.muted }}>Email</label>
              <input
                type="email"
                placeholder="you@company.com"
                style={inputStyle}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: C.muted }}>Password</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="At least 8 characters"
                  style={{ ...inputStyle, paddingRight: '44px' }}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2"
                  style={{ color: C.muted }}
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {password && password.length < 8 && (
                <p className="text-xs mt-1" style={{ color: C.red }}>{8 - password.length} more characters needed</p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl font-semibold text-sm"
              style={{ background: C.red, color: '#fff', opacity: loading ? 0.6 : 1, cursor: loading ? 'not-allowed' : 'pointer' }}
            >
              {loading ? "Creating account…" : "Create Account"}
            </button>
          </form>

          <p className="text-center text-sm mt-6" style={{ color: C.muted }}>
            Already have an account?{" "}
            <Link href="/login" className="font-medium" style={{ color: C.red }}>
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

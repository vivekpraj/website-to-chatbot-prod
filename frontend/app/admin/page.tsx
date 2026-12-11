"use client";

import { useEffect, useState } from "react";
import { getToken, getUserRole } from "@/lib/auth";
import { API_BASE_URL } from "@/lib/constants";
import Link from "next/link";
import { Users, MessageSquare, Loader, ArrowLeft, Activity, CheckCircle, XCircle, BarChart2, Bot, TrendingUp } from "lucide-react";

const C = {
  bg: '#0c0e0c',
  surface: '#161918',
  raised: '#1e2220',
  hairline: 'rgba(234,235,234,0.08)',
  text: '#eaebea',
  muted: 'rgba(234,235,234,0.45)',
  faint: 'rgba(234,235,234,0.18)',
  red: '#d8323c',
  redDim: 'rgba(216,50,60,0.12)',
};

type Stats = { total_users: number; total_bots: number; total_messages: number };
type ServiceStatus = { status: "healthy" | "degraded"; services: Record<string, string> };

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [healthData, setHealthData] = useState<ServiceStatus | null>(null);
  const [healthLoading, setHealthLoading] = useState(false);

  async function checkServices() {
    setHealthLoading(true);
    setHealthData(null);
    try {
      const res = await fetch(`${API_BASE_URL}/health`, { headers: { Authorization: `Bearer ${getToken()}` } });
      const raw = await res.json();
      const data = Array.isArray(raw) ? raw[0] : raw;
      if (data && typeof data.services === "object") setHealthData(data);
      else setHealthData({ status: "degraded", services: { error: "FAIL: Unexpected response format" } });
    } catch {
      setHealthData({ status: "degraded", services: { error: "FAIL: Could not reach backend" } });
    } finally { setHealthLoading(false); }
  }

  useEffect(() => {
    if (getUserRole() !== "super_admin") { window.location.href = "/dashboard"; return; }
    fetchStats();
  }, []);

  async function fetchStats() {
    try {
      const res = await fetch(`${API_BASE_URL}/admin/stats`, { headers: { Authorization: `Bearer ${getToken()}` } });
      const data = await res.json();
      if (!res.ok) { setError(data.detail || "Failed to load stats"); return; }
      setStats(data);
    } catch { setError("Something went wrong"); }
    finally { setLoading(false); }
  }

  return (
    <div className="min-h-screen" style={{ background: C.bg, color: C.text }}>
      <header style={{ borderBottom: `1px solid ${C.hairline}` }}>
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center gap-4">
          <Link href="/dashboard" style={{ color: C.muted }}><ArrowLeft className="w-5 h-5" /></Link>
          <span className="text-lg font-bold" style={{ letterSpacing: '-0.02em' }}>
            <span style={{ color: C.text }}>Admin</span><span style={{ color: C.red }}>Panel</span>
          </span>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12">
        <div className="mb-10">
          <h1 className="text-3xl font-bold mb-1">Overview</h1>
          <p className="text-sm" style={{ color: C.muted }}>Platform-wide statistics and controls</p>
        </div>

        {loading && <div className="flex justify-center py-32"><Loader className="w-7 h-7 animate-spin" style={{ color: C.muted }} /></div>}

        {error && (
          <div className="px-4 py-3 rounded-xl mb-6 text-sm" style={{ background: C.redDim, border: `1px solid rgba(216,50,60,0.25)`, color: C.red }}>{error}</div>
        )}

        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-10">
            {[
              { label: 'Total Users', value: stats.total_users, icon: <Users className="w-5 h-5" /> },
              { label: 'Total Bots', value: stats.total_bots, icon: <Bot className="w-5 h-5" /> },
              { label: 'Total Messages', value: stats.total_messages, icon: <MessageSquare className="w-5 h-5" /> },
            ].map((s) => (
              <div key={s.label} className="rounded-2xl p-6 text-center" style={{ background: C.surface, border: `1px solid ${C.hairline}` }}>
                <div className="flex justify-center mb-3" style={{ color: C.muted }}>{s.icon}</div>
                <p className="text-3xl font-bold mb-1">{s.value}</p>
                <p className="text-sm" style={{ color: C.muted }}>{s.label}</p>
              </div>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
          {[
            { href: '/admin/users', icon: <Users className="w-6 h-6" />, label: 'Users', desc: 'View and manage all registered users' },
            { href: '/admin/bots', icon: <Bot className="w-6 h-6" />, label: 'Bots', desc: 'View and manage all created bots' },
            { href: '/admin/analytics', icon: <TrendingUp className="w-6 h-6" />, label: 'Analytics', desc: 'View platform usage and trends' },
          ].map((card) => (
            <Link key={card.href} href={card.href}>
              <div className="rounded-2xl p-6 cursor-pointer transition-all" style={{ background: C.surface, border: `1px solid ${C.hairline}` }}>
                <div className="mb-3" style={{ color: C.red }}>{card.icon}</div>
                <h2 className="text-base font-semibold mb-1">{card.label}</h2>
                <p className="text-sm" style={{ color: C.muted }}>{card.desc}</p>
              </div>
            </Link>
          ))}
        </div>

        <Link href="/admin/evals">
          <div className="flex items-center justify-between p-5 rounded-2xl mb-10 cursor-pointer" style={{ background: C.surface, border: `1px solid ${C.hairline}` }}>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: C.redDim }}>
                <BarChart2 className="w-4 h-4" style={{ color: C.red }} />
              </div>
              <div>
                <div className="font-semibold text-sm">Retrieval Evals</div>
                <div className="text-xs" style={{ color: C.muted }}>Avg scores, threshold failures, worst queries per bot</div>
              </div>
            </div>
            <span className="text-xs px-2 py-1 rounded-full font-semibold" style={{ background: C.redDim, color: C.red, border: `1px solid rgba(216,50,60,0.3)` }}>Tier 1</span>
          </div>
        </Link>

        <div className="rounded-2xl p-6" style={{ background: C.surface, border: `1px solid ${C.hairline}` }}>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <Activity className="w-5 h-5" style={{ color: C.muted }} />
              <h2 className="text-base font-semibold">Service Health</h2>
              {healthData && (
                <span className="text-xs px-2 py-1 rounded-full font-medium" style={
                  healthData.status === "healthy"
                    ? { background: 'rgba(34,197,94,0.1)', color: '#4ade80', border: '1px solid rgba(34,197,94,0.2)' }
                    : { background: C.redDim, color: C.red, border: `1px solid rgba(216,50,60,0.25)` }
                }>{healthData.status}</span>
              )}
            </div>
            <button
              onClick={checkServices}
              disabled={healthLoading}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-xl"
              style={{ background: C.red, color: '#fff', opacity: healthLoading ? 0.6 : 1 }}
            >
              {healthLoading ? <Loader className="w-4 h-4 animate-spin" /> : <Activity className="w-4 h-4" />}
              {healthLoading ? "Checking…" : "Check Services"}
            </button>
          </div>

          {!healthData && !healthLoading && (
            <p className="text-sm" style={{ color: C.faint }}>Click "Check Services" to run a live health check on all external services.</p>
          )}

          {healthData && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {Object.entries(healthData.services).map(([name, status]) => {
                const ok = status === "ok";
                const label = name.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
                return (
                  <div key={name} className="flex items-start gap-3 p-3 rounded-xl border" style={
                    ok
                      ? { background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.2)' }
                      : { background: C.redDim, border: `1px solid rgba(216,50,60,0.25)` }
                  }>
                    {ok
                      ? <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" style={{ color: '#4ade80' }} />
                      : <XCircle className="w-4 h-4 shrink-0 mt-0.5" style={{ color: C.red }} />}
                    <div className="min-w-0">
                      <p className="text-sm font-medium" style={{ color: ok ? '#4ade80' : C.red }}>{label}</p>
                      {!ok && <p className="text-xs mt-0.5 break-all" style={{ color: C.red }}>{status.replace("FAIL: ", "")}</p>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

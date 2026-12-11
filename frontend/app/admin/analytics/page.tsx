"use client";

import { useEffect, useState } from "react";
import { getToken, getUserRole } from "@/lib/auth";
import { API_BASE_URL } from "@/lib/constants";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend
} from "recharts";
import { Bot, Users, MessageSquare, Clock, Zap, TrendingUp, Loader, ArrowLeft } from "lucide-react";
import Link from "next/link";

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

type AnalyticsData = {
  messages_per_day: { date: string; count: number }[];
  users_per_day: { date: string; count: number }[];
  bots_per_day: { date: string; count: number }[];
  unique_sessions_per_day: { date: string; count: number }[];
  top_bots: { bot_id: string; website_url: string; message_count: number; owner_email: string; last_used_at: string | null }[];
  avg_response_time_ms: number;
};

const DAYS_OPTIONS = [7, 30, 90];

export default function AdminAnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState(30);

  useEffect(() => {
    if (getUserRole() !== "super_admin") { window.location.href = "/dashboard"; return; }
    fetchAnalytics();
  }, [days]);

  async function fetchAnalytics() {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/admin/analytics?days=${days}`, { headers: { Authorization: `Bearer ${getToken()}` } });
      const json = await res.json();
      if (res.ok) setData(json);
    } finally { setLoading(false); }
  }

  function getMergedChartData() {
    if (!data) return [];
    const dateMap: Record<string, Record<string, unknown>> = {};
    data.messages_per_day.forEach(({ date, count }) => { if (!dateMap[date]) dateMap[date] = { date }; dateMap[date].messages = count; });
    data.users_per_day.forEach(({ date, count }) => { if (!dateMap[date]) dateMap[date] = { date }; dateMap[date].users = count; });
    data.bots_per_day.forEach(({ date, count }) => { if (!dateMap[date]) dateMap[date] = { date }; dateMap[date].bots = count; });
    data.unique_sessions_per_day.forEach(({ date, count }) => { if (!dateMap[date]) dateMap[date] = { date }; dateMap[date].sessions = count; });
    return Object.values(dateMap).sort((a, b) => (a.date as string).localeCompare(b.date as string));
  }

  const chartData = getMergedChartData();
  const totalMessages = data?.messages_per_day.reduce((s, d) => s + d.count, 0) || 0;
  const totalNewUsers = data?.users_per_day.reduce((s, d) => s + d.count, 0) || 0;
  const totalNewBots = data?.bots_per_day.reduce((s, d) => s + d.count, 0) || 0;
  const totalSessions = data?.unique_sessions_per_day.reduce((s, d) => s + d.count, 0) || 0;

  return (
    <div className="min-h-screen" style={{ background: C.bg, color: C.text }}>
      <header style={{ borderBottom: `1px solid ${C.hairline}` }}>
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/admin" style={{ color: C.muted }}><ArrowLeft className="w-5 h-5" /></Link>
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4" style={{ color: C.muted }} />
              <span className="font-semibold">Analytics</span>
            </div>
          </div>
          <div className="flex gap-2">
            {DAYS_OPTIONS.map((d) => (
              <button
                key={d}
                onClick={() => setDays(d)}
                className="px-3 py-1.5 rounded-lg text-sm font-medium transition"
                style={days === d
                  ? { background: C.red, color: '#fff' }
                  : { background: C.raised, color: C.muted, border: `1px solid ${C.hairline}` }
                }
              >{d}d</button>
            ))}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12">
        {loading ? (
          <div className="flex justify-center py-32"><Loader className="w-7 h-7 animate-spin" style={{ color: C.muted }} /></div>
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-5 mb-8">
              {[
                { label: 'Messages', value: totalMessages, icon: <MessageSquare className="w-4 h-4" /> },
                { label: 'New Users', value: totalNewUsers, icon: <Users className="w-4 h-4" /> },
                { label: 'New Bots', value: totalNewBots, icon: <Bot className="w-4 h-4" /> },
                { label: 'Unique Sessions', value: totalSessions, icon: <Zap className="w-4 h-4" /> },
              ].map((s) => (
                <div key={s.label} className="rounded-2xl p-5" style={{ background: C.surface, border: `1px solid ${C.hairline}` }}>
                  <div className="flex items-center gap-2 mb-3" style={{ color: C.muted }}>
                    {s.icon}<p className="text-xs">{s.label}</p>
                  </div>
                  <p className="text-2xl font-bold">{s.value.toLocaleString()}</p>
                  <p className="text-xs mt-1" style={{ color: C.faint }}>Last {days} days</p>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-4 rounded-2xl p-5 mb-8" style={{ background: C.surface, border: `1px solid ${C.hairline}` }}>
              <Clock className="w-6 h-6" style={{ color: C.muted }} />
              <div>
                <p className="text-xs" style={{ color: C.muted }}>Avg Response Time</p>
                <p className="text-xl font-bold">{data?.avg_response_time_ms ?? 0} ms</p>
              </div>
            </div>

            <div className="rounded-2xl p-6 mb-8" style={{ background: C.surface, border: `1px solid ${C.hairline}` }}>
              <h2 className="text-base font-semibold mb-6">Activity Over Time</h2>
              {chartData.length === 0 ? (
                <p className="text-center py-12 text-sm" style={{ color: C.muted }}>No data for this period</p>
              ) : (
                <ResponsiveContainer width="100%" height={280}>
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(234,235,234,0.06)" />
                    <XAxis dataKey="date" stroke="rgba(234,235,234,0.25)" tick={{ fontSize: 11 }} tickFormatter={(v) => v.slice(5)} />
                    <YAxis stroke="rgba(234,235,234,0.25)" tick={{ fontSize: 11 }} />
                    <Tooltip contentStyle={{ backgroundColor: C.surface, border: `1px solid ${C.hairline}`, borderRadius: '12px', color: C.text }} />
                    <Legend />
                    <Line type="monotone" dataKey="messages" stroke={C.red} strokeWidth={2} dot={false} name="Messages" />
                    <Line type="monotone" dataKey="sessions" stroke="rgba(234,235,234,0.5)" strokeWidth={2} dot={false} name="Sessions" />
                    <Line type="monotone" dataKey="users" stroke="#22c55e" strokeWidth={2} dot={false} name="New Users" />
                    <Line type="monotone" dataKey="bots" stroke="#facc15" strokeWidth={2} dot={false} name="New Bots" />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>

            <div className="rounded-2xl p-6" style={{ background: C.surface, border: `1px solid ${C.hairline}` }}>
              <h2 className="text-base font-semibold mb-6">Top Bots by Messages</h2>
              {data?.top_bots.length === 0 ? (
                <p className="text-center py-8 text-sm" style={{ color: C.muted }}>No bots yet</p>
              ) : (
                <div className="space-y-3">
                  {data?.top_bots.map((bot, i) => (
                    <div key={bot.bot_id} className="flex items-center justify-between p-4 rounded-xl" style={{ border: `1px solid ${C.hairline}` }}>
                      <div className="flex items-center gap-4">
                        <span className="text-xl font-bold" style={{ color: C.faint }}>#{i + 1}</span>
                        <div>
                          <p className="text-sm font-medium truncate max-w-xs">{bot.website_url}</p>
                          <p className="text-xs" style={{ color: C.muted }}>{bot.owner_email}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold" style={{ color: C.red }}>{bot.message_count}</p>
                        <p className="text-xs" style={{ color: C.faint }}>messages</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}

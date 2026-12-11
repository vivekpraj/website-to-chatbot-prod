"use client";

import { useEffect, useState } from "react";
import { getToken, getUserRole } from "@/lib/auth";
import { API_BASE_URL } from "@/lib/constants";
import { Bot, Loader, Trash2, ArrowLeft, CheckCircle, Clock, AlertCircle } from "lucide-react";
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

type BotType = {
  bot_id: string;
  website_url: string;
  status: string;
  message_count: number;
  owner_email: string;
  created_at: string;
};

function StatusChip({ status }: { status: string }) {
  if (status === "ready") return (
    <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium" style={{ background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.2)', color: '#4ade80' }}>
      <CheckCircle className="w-3.5 h-3.5" />{status}
    </span>
  );
  if (status === "processing") return (
    <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium" style={{ background: 'rgba(234,179,8,0.1)', border: '1px solid rgba(234,179,8,0.2)', color: '#facc15' }}>
      <Clock className="w-3.5 h-3.5" />{status}
    </span>
  );
  return (
    <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium" style={{ background: 'rgba(216,50,60,0.12)', border: '1px solid rgba(216,50,60,0.25)', color: '#d8323c' }}>
      <AlertCircle className="w-3.5 h-3.5" />{status}
    </span>
  );
}

export default function AdminBotsPage() {
  const [bots, setBots] = useState<BotType[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (getUserRole() !== "super_admin") { window.location.href = "/dashboard"; return; }
    fetchBots();
  }, []);

  async function fetchBots() {
    try {
      const res = await fetch(`${API_BASE_URL}/admin/bots`, { headers: { Authorization: `Bearer ${getToken()}` } });
      const data = await res.json();
      if (res.ok) setBots(data);
    } finally { setLoading(false); }
  }

  async function deleteBot(botId: string) {
    if (!confirm("Delete this bot?")) return;
    try {
      await fetch(`${API_BASE_URL}/admin/bots/${botId}`, { method: "DELETE", headers: { Authorization: `Bearer ${getToken()}` } });
      setBots(prev => prev.filter(b => b.bot_id !== botId));
    } catch { alert("Failed to delete bot"); }
  }

  return (
    <div className="min-h-screen" style={{ background: C.bg, color: C.text }}>
      <header style={{ borderBottom: `1px solid ${C.hairline}` }}>
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center gap-4">
          <Link href="/admin" style={{ color: C.muted }}><ArrowLeft className="w-5 h-5" /></Link>
          <div className="flex items-center gap-2">
            <Bot className="w-4 h-4" style={{ color: C.muted }} />
            <span className="font-semibold">All Bots</span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-1">Bots</h1>
          <p className="text-sm" style={{ color: C.muted }}>{bots.length} total bots in the system</p>
        </div>

        {loading && <div className="flex justify-center py-32"><Loader className="w-7 h-7 animate-spin" style={{ color: C.muted }} /></div>}

        {!loading && bots.length === 0 && (
          <div className="rounded-3xl p-12 text-center" style={{ background: C.surface, border: `1px solid ${C.hairline}` }}>
            <Bot className="w-12 h-12 mx-auto mb-4" style={{ color: C.faint }} />
            <p style={{ color: C.muted }}>No bots found</p>
          </div>
        )}

        <div className="space-y-3">
          {bots.map((bot) => (
            <div key={bot.bot_id} className="rounded-2xl p-5" style={{ background: C.surface, border: `1px solid ${C.hairline}` }}>
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: C.raised }}>
                    <Bot className="w-5 h-5" style={{ color: C.muted }} />
                  </div>
                  <div>
                    <p className="font-medium text-sm truncate max-w-md">{bot.website_url}</p>
                    <p className="text-xs mt-0.5" style={{ color: C.muted }}>{bot.owner_email}</p>
                    <p className="text-xs mt-0.5" style={{ color: C.faint }}>Created {new Date(bot.created_at).toLocaleDateString()}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right">
                    <p className="text-xl font-bold" style={{ color: C.red }}>{bot.message_count}</p>
                    <p className="text-xs" style={{ color: C.faint }}>messages</p>
                  </div>
                  <StatusChip status={bot.status} />
                  <button onClick={() => deleteBot(bot.bot_id)} className="p-2 rounded-xl" style={{ background: C.redDim, border: `1px solid rgba(216,50,60,0.25)`, color: C.red }}>
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

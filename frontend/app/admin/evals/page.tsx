"use client";

import { useEffect, useState } from "react";
import { getToken, getUserRole } from "@/lib/auth";
import { API_BASE_URL } from "@/lib/constants";
import Link from "next/link";
import { ArrowLeft, AlertTriangle, CheckCircle, BarChart2, Loader, ExternalLink } from "lucide-react";

const THRESHOLD = 0.45;

type BotSummary = {
  bot_id: string;
  bot_name: string | null;
  website_url: string | null;
  total_messages: number;
  avg_retrieval_score: number | null;
  low_score_count: number;
  low_score_pct: number;
};

type WorstQuery = {
  user_message: string;
  retrieval_score: number;
  bot_id: number;
  created_at: string | null;
};

type ScoreDistribution = {
  "0.0-0.3": number;
  "0.3-0.45": number;
  "0.45-0.7": number;
  "0.7-1.0": number;
};

type EvalsData = {
  threshold: number;
  bot_summaries: BotSummary[];
  worst_queries: WorstQuery[];
  score_distribution: ScoreDistribution;
};

function ScoreBar({ score }: { score: number | null }) {
  if (score === null) return <span className="text-zinc-500 text-sm">No data</span>;
  const pct = Math.round(score * 100);
  const color = score >= THRESHOLD ? "bg-green-500" : score >= 0.3 ? "bg-yellow-500" : "bg-red-500";
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-2 bg-zinc-800 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-sm font-mono w-10 text-right">{score.toFixed(2)}</span>
    </div>
  );
}

function ScoreBadge({ score }: { score: number }) {
  const color =
    score >= THRESHOLD
      ? "bg-green-500/15 text-green-400 border-green-500/30"
      : score >= 0.3
      ? "bg-yellow-500/15 text-yellow-400 border-yellow-500/30"
      : "bg-red-500/15 text-red-400 border-red-500/30";
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-mono font-semibold border ${color}`}>
      {score.toFixed(3)}
    </span>
  );
}

export default function EvalsPage() {
  const [data, setData] = useState<EvalsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const role = getUserRole();
    if (role !== "super_admin") {
      setError("Admin access only.");
      setLoading(false);
      return;
    }
    fetchEvals();
  }, []);

  async function fetchEvals() {
    setLoading(true);
    setError("");
    try {
      const token = getToken();
      const res = await fetch(`${API_BASE_URL}/admin/evals`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setData(json);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to load evals data");
    } finally {
      setLoading(false);
    }
  }

  const totalMessages = data?.bot_summaries.reduce((s, b) => s + b.total_messages, 0) ?? 0;
  const totalLow = data?.bot_summaries.reduce((s, b) => s + b.low_score_count, 0) ?? 0;
  const globalAvg =
    data && data.bot_summaries.length > 0
      ? data.bot_summaries
          .filter((b) => b.avg_retrieval_score !== null)
          .reduce((s, b) => s + (b.avg_retrieval_score ?? 0), 0) /
        data.bot_summaries.filter((b) => b.avg_retrieval_score !== null).length
      : null;

  const dist = data?.score_distribution;
  const distTotal = dist
    ? dist["0.0-0.3"] + dist["0.3-0.45"] + dist["0.45-0.7"] + dist["0.7-1.0"]
    : 0;

  return (
    <div className="min-h-screen" style={{ background: '#0c0e0c', color: '#eaebea' }}>
      {/* Header */}
      <div className="px-6 py-4 flex items-center justify-between" style={{ borderBottom: '1px solid rgba(234,235,234,0.08)' }}>
        <div className="flex items-center gap-4">
          <Link href="/admin" className="flex items-center gap-1 text-sm" style={{ color: 'rgba(234,235,234,0.45)' }}>
            <ArrowLeft className="w-4 h-4" /> Admin
          </Link>
          <div className="w-px h-4" style={{ background: 'rgba(234,235,234,0.08)' }} />
          <div className="flex items-center gap-2">
            <BarChart2 className="w-5 h-5" style={{ color: '#d8323c' }} />
            <span className="font-bold text-lg">Retrieval Evals</span>
          </div>
          <span className="text-xs px-2 py-0.5 rounded-full font-semibold" style={{ background: 'rgba(216,50,60,0.12)', color: '#d8323c', border: '1px solid rgba(216,50,60,0.3)' }}>
            Tier 1
          </span>
        </div>
        <button
          onClick={fetchEvals}
          className="text-sm text-zinc-400 hover:text-white transition flex items-center gap-1"
        >
          {loading ? <Loader className="w-4 h-4 animate-spin" /> : "↻ Refresh"}
        </button>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-8" style={{ background: '#0c0e0c' }}>

        {error && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-sm">
            {error}
          </div>
        )}

        {loading && !data && (
          <div className="flex items-center justify-center py-32 text-zinc-500 gap-2">
            <Loader className="w-5 h-5 animate-spin" />
            Loading eval data...
          </div>
        )}

        {data && (
          <>
            {/* Summary cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
                <div className="text-zinc-500 text-xs font-semibold uppercase tracking-wider mb-1">Total Queries</div>
                <div className="text-2xl font-bold">{totalMessages}</div>
                <div className="text-zinc-500 text-xs mt-1">with retrieval score</div>
              </div>
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
                <div className="text-zinc-500 text-xs font-semibold uppercase tracking-wider mb-1">Global Avg Score</div>
                <div className={`text-2xl font-bold font-mono ${globalAvg !== null && globalAvg >= THRESHOLD ? "text-green-400" : "text-yellow-400"}`}>
                  {globalAvg !== null ? globalAvg.toFixed(3) : "—"}
                </div>
                <div className="text-zinc-500 text-xs mt-1">threshold: {THRESHOLD}</div>
              </div>
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
                <div className="text-zinc-500 text-xs font-semibold uppercase tracking-wider mb-1">Below Threshold</div>
                <div className="text-2xl font-bold text-red-400">{totalLow}</div>
                <div className="text-zinc-500 text-xs mt-1">
                  {totalMessages > 0 ? `${((totalLow / totalMessages) * 100).toFixed(1)}% of queries` : "no data"}
                </div>
              </div>
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
                <div className="text-zinc-500 text-xs font-semibold uppercase tracking-wider mb-1">Bots Tracked</div>
                <div className="text-2xl font-bold">{data.bot_summaries.length}</div>
                <div className="text-zinc-500 text-xs mt-1">with eval data</div>
              </div>
            </div>

            {/* Score distribution */}
            {distTotal > 0 && (
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 mb-8">
                <div className="font-semibold mb-4 text-sm text-zinc-300 uppercase tracking-wider">Score Distribution</div>
                <div className="space-y-3">
                  {(["0.0-0.3", "0.3-0.45", "0.45-0.7", "0.7-1.0"] as const).map((bucket) => {
                    const count = dist![bucket];
                    const pct = distTotal > 0 ? (count / distTotal) * 100 : 0;
                    const color =
                      bucket === "0.0-0.3" ? "bg-red-500"
                      : bucket === "0.3-0.45" ? "bg-yellow-500"
                      : bucket === "0.45-0.7" ? "bg-green-400"
                      : "bg-green-500";
                    const label =
                      bucket === "0.0-0.3" ? "Bad (hallucination risk)"
                      : bucket === "0.3-0.45" ? "Borderline"
                      : bucket === "0.45-0.7" ? "Good"
                      : "Excellent";
                    return (
                      <div key={bucket} className="flex items-center gap-3">
                        <div className="w-28 text-xs font-mono text-zinc-400">{bucket}</div>
                        <div className="flex-1 h-5 bg-zinc-800 rounded overflow-hidden">
                          <div className={`h-full ${color} transition-all`} style={{ width: `${pct}%` }} />
                        </div>
                        <div className="w-8 text-xs text-right font-mono text-zinc-300">{count}</div>
                        <div className="w-28 text-xs text-zinc-500">{label}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Per-bot table */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl mb-8 overflow-hidden">
              <div className="px-5 py-4 border-b border-zinc-800 font-semibold text-sm text-zinc-300 uppercase tracking-wider">
                Per-Bot Summary
              </div>
              {data.bot_summaries.length === 0 ? (
                <div className="p-8 text-center text-zinc-500 text-sm">No eval data yet — send some chat messages first.</div>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-zinc-800 text-zinc-500 text-xs uppercase tracking-wider">
                      <th className="text-left px-5 py-3 font-semibold">Bot</th>
                      <th className="text-left px-4 py-3 font-semibold">Messages</th>
                      <th className="text-left px-4 py-3 font-semibold w-48">Avg Score</th>
                      <th className="text-left px-4 py-3 font-semibold">Below Threshold</th>
                      <th className="text-left px-4 py-3 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.bot_summaries.map((bot) => (
                      <tr key={bot.bot_id} className="border-b border-zinc-800/50 hover:bg-zinc-800/30 transition">
                        <td className="px-5 py-3">
                          <div className="font-medium">{bot.bot_name ?? "Unnamed"}</div>
                          <div className="text-zinc-500 text-xs truncate max-w-xs">{bot.website_url}</div>
                        </td>
                        <td className="px-4 py-3 font-mono">{bot.total_messages}</td>
                        <td className="px-4 py-3 w-48">
                          <ScoreBar score={bot.avg_retrieval_score} />
                        </td>
                        <td className="px-4 py-3">
                          <span className={bot.low_score_pct > 20 ? "text-red-400" : bot.low_score_pct > 10 ? "text-yellow-400" : "text-green-400"}>
                            {bot.low_score_count} ({bot.low_score_pct}%)
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {bot.avg_retrieval_score !== null && bot.avg_retrieval_score >= THRESHOLD ? (
                            <span className="flex items-center gap-1 text-green-400 text-xs"><CheckCircle className="w-3 h-3" /> Healthy</span>
                          ) : (
                            <span className="flex items-center gap-1 text-red-400 text-xs"><AlertTriangle className="w-3 h-3" /> Needs attention</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* Worst queries */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-zinc-800 flex items-center justify-between">
                <div className="font-semibold text-sm text-zinc-300 uppercase tracking-wider">
                  Worst Queries — Below Threshold
                </div>
                <span className="text-xs text-zinc-500">Top 20 lowest scoring</span>
              </div>
              {data.worst_queries.length === 0 ? (
                <div className="p-8 text-center text-zinc-500 text-sm flex flex-col items-center gap-2">
                  <CheckCircle className="w-8 h-8 text-green-500/50" />
                  No queries below threshold — retrieval is healthy.
                </div>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-zinc-800 text-zinc-500 text-xs uppercase tracking-wider">
                      <th className="text-left px-5 py-3 font-semibold">Query</th>
                      <th className="text-left px-4 py-3 font-semibold">Score</th>
                      <th className="text-left px-4 py-3 font-semibold">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.worst_queries.map((q, i) => (
                      <tr key={i} className="border-b border-zinc-800/50 hover:bg-zinc-800/30 transition">
                        <td className="px-5 py-3 max-w-md">
                          <span className="text-zinc-200">{q.user_message}</span>
                        </td>
                        <td className="px-4 py-3">
                          <ScoreBadge score={q.retrieval_score} />
                        </td>
                        <td className="px-4 py-3 text-zinc-500 text-xs">
                          {q.created_at ? new Date(q.created_at).toLocaleDateString() : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* Footer note */}
            <div className="mt-6 text-xs text-zinc-600 text-center">
              Retrieval threshold: {THRESHOLD} · Scores below this trigger "I don&apos;t have that information" response · Data from <code className="font-mono">chat_logs.retrieval_score</code>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

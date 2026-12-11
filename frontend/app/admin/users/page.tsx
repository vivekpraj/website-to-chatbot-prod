"use client";

import { useEffect, useState } from "react";
import { getToken, getUserRole } from "@/lib/auth";
import { API_BASE_URL } from "@/lib/constants";
import { Users, Loader, Trash2, ArrowLeft, Bot, Pencil, Check, X } from "lucide-react";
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

type User = {
  id: number;
  email: string;
  name: string;
  role: string;
  bot_count: number;
  bot_limit: number;
  created_at: string;
};

const inputStyle = {
  width: '100%',
  background: C.bg,
  border: `1px solid ${C.hairline}`,
  borderRadius: '8px',
  padding: '8px 12px',
  color: C.text,
  fontSize: '13px',
  outline: 'none',
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editBotLimit, setEditBotLimit] = useState(1);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (getUserRole() !== "super_admin") { window.location.href = "/dashboard"; return; }
    fetchUsers();
  }, []);

  async function fetchUsers() {
    try {
      const res = await fetch(`${API_BASE_URL}/admin/users`, { headers: { Authorization: `Bearer ${getToken()}` } });
      const data = await res.json();
      if (!res.ok) { setError(data.detail || "Failed to load users"); return; }
      setUsers(data);
    } catch { setError("Something went wrong"); }
    finally { setLoading(false); }
  }

  function startEdit(user: User) { setEditingId(user.id); setEditName(user.name); setEditBotLimit(user.bot_limit || 1); }
  function cancelEdit() { setEditingId(null); }

  async function saveEdit(userId: number) {
    setSaving(true);
    try {
      const res = await fetch(`${API_BASE_URL}/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify({ name: editName, bot_limit: editBotLimit }),
      });
      const data = await res.json();
      if (!res.ok) { alert(`Error ${res.status}: ${JSON.stringify(data)}`); return; }
      setEditingId(null);
      await fetchUsers();
    } catch (e) { alert(`Network error: ${e}`); }
    finally { setSaving(false); }
  }

  async function deleteUser(userId: number) {
    if (!confirm("Delete this user and all their bots?")) return;
    try {
      await fetch(`${API_BASE_URL}/admin/users/${userId}`, { method: "DELETE", headers: { Authorization: `Bearer ${getToken()}` } });
      setUsers(prev => prev.filter(u => u.id !== userId));
    } catch { alert("Failed to delete user"); }
  }

  return (
    <div className="min-h-screen" style={{ background: C.bg, color: C.text }}>
      <header style={{ borderBottom: `1px solid ${C.hairline}` }}>
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center gap-4">
          <Link href="/admin" style={{ color: C.muted }}><ArrowLeft className="w-5 h-5" /></Link>
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4" style={{ color: C.muted }} />
            <span className="font-semibold">All Users</span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-1">Users</h1>
          <p className="text-sm" style={{ color: C.muted }}>{users.length} registered users</p>
        </div>

        {loading && <div className="flex justify-center py-32"><Loader className="w-7 h-7 animate-spin" style={{ color: C.muted }} /></div>}
        {error && <div className="px-4 py-3 rounded-xl mb-6 text-sm" style={{ background: C.redDim, border: `1px solid rgba(216,50,60,0.25)`, color: C.red }}>{error}</div>}

        <div className="space-y-3">
          {users.map((user) => {
            const isEditing = editingId === user.id;
            return (
              <div key={user.id} className="rounded-2xl p-5" style={{ background: C.surface, border: `1px solid ${C.hairline}` }}>
                {isEditing ? (
                  <div className="space-y-4">
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs mb-1" style={{ color: C.muted }}>Name</label>
                        <input value={editName} onChange={e => setEditName(e.target.value)} style={inputStyle} />
                      </div>
                      <div>
                        <label className="block text-xs mb-1" style={{ color: C.muted }}>Bot Limit</label>
                        <input type="number" min={1} max={100} value={editBotLimit} onChange={e => setEditBotLimit(Number(e.target.value))} style={inputStyle} />
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => saveEdit(user.id)} disabled={saving} className="flex items-center gap-1.5 px-4 py-2 text-white text-sm rounded-xl" style={{ background: '#22c55e', opacity: saving ? 0.6 : 1 }}>
                        {saving ? <Loader className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />} Save
                      </button>
                      <button onClick={cancelEdit} className="flex items-center gap-1.5 px-4 py-2 text-sm rounded-xl" style={{ background: C.raised, color: C.muted, border: `1px solid ${C.hairline}` }}>
                        <X className="w-3.5 h-3.5" /> Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: C.raised }}>
                        <Users className="w-5 h-5" style={{ color: C.muted }} />
                      </div>
                      <div>
                        <p className="font-medium text-sm">{user.name}</p>
                        <p className="text-xs" style={{ color: C.muted }}>{user.email}</p>
                        <p className="text-xs mt-0.5" style={{ color: C.faint }}>Joined {new Date(user.created_at).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg" style={{ background: C.raised, color: C.muted, border: `1px solid ${C.hairline}` }}>
                        <Bot className="w-3.5 h-3.5" />{user.bot_count}/{user.bot_limit || 1} bots
                      </div>
                      <span className="px-2.5 py-1 rounded-full text-xs font-medium" style={
                        user.role === "super_admin"
                          ? { background: C.redDim, color: C.red, border: `1px solid rgba(216,50,60,0.25)` }
                          : { background: C.raised, color: C.muted, border: `1px solid ${C.hairline}` }
                      }>{user.role}</span>
                      <button onClick={() => startEdit(user)} className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-lg" style={{ background: C.raised, color: C.muted, border: `1px solid ${C.hairline}` }}>
                        <Pencil className="w-3.5 h-3.5" /> Edit
                      </button>
                      {user.role !== "super_admin" && (
                        <button onClick={() => deleteUser(user.id)} className="p-2 rounded-xl" style={{ background: C.redDim, border: `1px solid rgba(216,50,60,0.25)`, color: C.red }}>
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}

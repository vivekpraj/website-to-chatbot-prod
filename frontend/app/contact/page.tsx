"use client";

import { useState } from 'react';
import { Send, CheckCircle, AlertCircle } from 'lucide-react';
import Link from 'next/link';
import emailjs from '@emailjs/browser';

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

const EMAILJS_SERVICE_ID  = process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID  ?? '';
const EMAILJS_TEMPLATE_ID = process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID ?? '';
const EMAILJS_PUBLIC_KEY  = process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY  ?? '';

export default function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await emailjs.send(
        EMAILJS_SERVICE_ID,
        EMAILJS_TEMPLATE_ID,
        { from_name: form.name, from_email: form.email, message: form.message },
        EMAILJS_PUBLIC_KEY,
      );
      setSent(true);
    } catch (err) {
      console.error('EmailJS error:', err);
      setError('Failed to send message. Please email us directly.');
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
    <div className="min-h-screen" style={{ background: C.bg, color: C.text }}>
      <header style={{ borderBottom: `1px solid ${C.hairline}` }}>
        <div className="max-w-7xl mx-auto px-6 py-4">
          <Link href="/" className="text-lg font-bold" style={{ letterSpacing: '-0.02em' }}>
            <span style={{ color: C.text }}>Custom</span><span style={{ color: C.red }}>Bot</span>
          </Link>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-6 py-20">
        <div className="mb-10">
          <h1 className="text-3xl font-bold mb-2" style={{ letterSpacing: '-0.03em' }}>Contact us</h1>
          <p className="text-sm" style={{ color: C.muted }}>
            Questions about pricing, your account, or anything else?{' '}
            We'll get back to you quickly.
          </p>
          <p className="text-sm mt-1" style={{ color: C.faint }}>
            Or email directly:{' '}
            <a href="mailto:vivekpraja007@gmail.com" style={{ color: C.muted }}>
              vivekpraja007@gmail.com
            </a>
          </p>
        </div>

        {sent ? (
          <div className="rounded-2xl p-10 text-center" style={{ background: C.surface, border: `1px solid ${C.hairline}` }}>
            <CheckCircle className="w-10 h-10 mx-auto mb-4" style={{ color: '#4ade80' }} />
            <h2 className="text-xl font-bold mb-2">Message sent</h2>
            <p className="text-sm" style={{ color: C.muted }}>We'll get back to you as soon as possible.</p>
            <Link href="/" className="inline-block mt-6 text-sm" style={{ color: C.red }}>
              ← Back to home
            </Link>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl p-8 space-y-4"
            style={{ background: C.surface, border: `1px solid ${C.hairline}` }}
          >
            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: C.muted }}>Name</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Your name"
                style={inputStyle}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: C.muted }}>Email</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
                style={inputStyle}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: C.muted }}>Message</label>
              <textarea
                required
                rows={5}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="What can we help you with?"
                style={{ ...inputStyle, resize: 'none' }}
              />
            </div>

            {error && (
              <div className="flex items-center gap-2 text-sm px-4 py-3 rounded-xl" style={{ background: C.redDim, border: `1px solid rgba(216,50,60,0.25)`, color: C.red }}>
                <AlertCircle className="w-4 h-4 shrink-0" />
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex items-center justify-center gap-2 w-full py-3 rounded-xl font-semibold text-sm"
              style={{ background: C.red, color: '#fff', opacity: loading ? 0.6 : 1, cursor: loading ? 'not-allowed' : 'pointer' }}
            >
              {loading ? (
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              {loading ? 'Sending…' : 'Send message'}
            </button>
          </form>
        )}
      </main>

      <footer style={{ borderTop: `1px solid ${C.hairline}` }}>
        <div className="max-w-7xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-sm" style={{ color: C.faint }}>© 2026 CustomBot. All rights reserved.</p>
          <div className="flex gap-6 text-sm">
            <Link href="/pricing" style={{ color: C.muted }}>Pricing</Link>
            <Link href="/privacy" style={{ color: C.muted }}>Privacy</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

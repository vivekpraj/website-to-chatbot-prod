"use client";

import { Check, ArrowRight, Zap, Crown } from 'lucide-react';
import Link from 'next/link';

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

const FREE_FEATURES = [
  '1 chatbot',
  'Unlimited conversations',
  'Website crawler (up to 50 pages)',
  'Shareable chat link',
  'CustomBot branding shown',
];

const PRO_FEATURES = [
  'Up to 10 chatbots',
  'Unlimited conversations',
  'Website crawler (up to 500 pages)',
  'Shareable chat link',
  'Remove CustomBot branding',
  'Custom logo & colors',
  'Priority support',
];

function NavWordmark() {
  return (
    <span className="text-lg font-bold" style={{ letterSpacing: '-0.02em' }}>
      <span style={{ color: C.text }}>Custom</span><span style={{ color: C.red }}>Bot</span>
    </span>
  );
}

export default function PricingPage() {
  return (
    <div className="min-h-screen" style={{ background: C.bg, color: C.text }}>
      <header style={{ borderBottom: `1px solid ${C.hairline}` }}>
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/"><NavWordmark /></Link>
          <div className="flex items-center gap-5">
            <Link href="/login" className="text-sm font-medium" style={{ color: C.muted }}>Log in</Link>
            <Link
              href="/register"
              className="px-4 py-2 rounded-lg text-sm font-semibold"
              style={{ background: C.red, color: '#fff' }}
            >
              Get started
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-20">
        <div className="text-center mb-14">
          <h1 className="text-4xl sm:text-5xl font-bold mb-4" style={{ letterSpacing: '-0.03em' }}>
            Simple, honest pricing
          </h1>
          <p className="text-base" style={{ color: C.muted }}>
            Start free. Upgrade when you need more bots or want to remove branding.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Free Plan */}
          <div className="rounded-2xl p-8" style={{ background: C.surface, border: `1px solid ${C.hairline}` }}>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: C.raised }}>
                <Zap className="w-4 h-4" style={{ color: C.muted }} />
              </div>
              <div>
                <h2 className="text-base font-semibold" style={{ color: C.text }}>Free</h2>
                <p className="text-xs" style={{ color: C.muted }}>Get started at no cost</p>
              </div>
            </div>

            <div className="mb-8">
              <span className="text-5xl font-bold" style={{ color: C.text }}>$0</span>
              <span className="text-sm ml-2" style={{ color: C.muted }}>/ month</span>
            </div>

            <ul className="space-y-3 mb-8">
              {FREE_FEATURES.map((f) => (
                <li key={f} className="flex items-start gap-3 text-sm" style={{ color: C.muted }}>
                  <Check className="w-4 h-4 mt-0.5 shrink-0" style={{ color: C.faint }} />
                  {f}
                </li>
              ))}
            </ul>

            <Link
              href="/register"
              className="flex items-center justify-center gap-2 w-full py-3 rounded-xl text-sm font-semibold transition-opacity"
              style={{ background: C.raised, color: C.text, border: `1px solid ${C.hairline}` }}
            >
              Get started free
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Pro Plan */}
          <div className="rounded-2xl p-8 relative" style={{ background: C.surface, border: `1px solid ${C.red}` }}>
            <div className="absolute top-4 right-4 px-2.5 py-1 rounded-md text-xs font-semibold" style={{ background: C.red, color: '#fff' }}>
              POPULAR
            </div>

            <div className="flex items-center gap-3 mb-6">
              <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: C.redDim }}>
                <Crown className="w-4 h-4" style={{ color: C.red }} />
              </div>
              <div>
                <h2 className="text-base font-semibold" style={{ color: C.text }}>Pro</h2>
                <p className="text-xs" style={{ color: C.muted }}>For growing businesses</p>
              </div>
            </div>

            <div className="mb-8">
              <span className="text-5xl font-bold" style={{ color: C.red }}>Custom</span>
              <p className="text-sm mt-1" style={{ color: C.muted }}>Contact us for pricing</p>
            </div>

            <ul className="space-y-3 mb-8">
              {PRO_FEATURES.map((f) => (
                <li key={f} className="flex items-start gap-3 text-sm" style={{ color: C.muted }}>
                  <Check className="w-4 h-4 mt-0.5 shrink-0" style={{ color: C.red }} />
                  {f}
                </li>
              ))}
            </ul>

            <Link
              href="/contact"
              className="flex items-center justify-center gap-2 w-full py-3 rounded-xl text-sm font-semibold"
              style={{ background: C.red, color: '#fff' }}
            >
              Contact us
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </main>

      <footer style={{ borderTop: `1px solid ${C.hairline}` }}>
        <div className="max-w-7xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-sm" style={{ color: C.faint }}>© 2026 CustomBot. All rights reserved.</p>
          <div className="flex gap-6 text-sm">
            <Link href="/privacy" style={{ color: C.muted }}>Privacy</Link>
            <Link href="/contact" style={{ color: C.muted }}>Contact</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

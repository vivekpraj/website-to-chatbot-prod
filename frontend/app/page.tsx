"use client";

import React, { useState, useEffect } from 'react';
import { Plus_Jakarta_Sans } from 'next/font/google';
import { Menu, X, ArrowRight, Globe, RefreshCw, MessageSquare } from 'lucide-react';
import { getToken } from '@/lib/auth';

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
});

const C = {
  bg: '#0c0e0c',
  surface: '#161918',
  raised: '#1e2220',
  hairline: 'rgba(234,235,234,0.08)',
  text: '#eaebea',
  muted: 'rgba(234,235,234,0.45)',
  faint: 'rgba(234,235,234,0.18)',
  red: '#d8323c',
  redDim: '#2a1416',
};

export default function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    setIsLoggedIn(!!getToken());
  }, []);

  return (
    <div className={`${jakarta.className} min-h-screen`} style={{ background: C.bg, color: C.text }}>

      {/* Nav */}
      <header
        className="fixed top-0 w-full z-50"
        style={{ background: 'rgba(12,14,12,0.92)', backdropFilter: 'blur(12px)', borderBottom: `1px solid ${C.hairline}` }}
      >
        <div className="max-w-7xl mx-auto px-8 md:px-16 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <svg width="30" height="30" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <rect width="48" height="48" rx="11" fill="#161918"/>
              <rect x="7" y="15" width="13" height="3" rx="1.5" fill="#d8323c"/>
              <rect x="7" y="21" width="9" height="2" rx="1" fill="#1e2220"/>
              <rect x="7" y="25" width="11" height="2" rx="1" fill="#1e2220"/>
              <line x1="22" y1="17" x2="27" y2="17" stroke="#eaebea" strokeWidth="2" strokeLinecap="round"/>
              <polyline points="24.5,14.5 27.5,17 24.5,19.5" stroke="#eaebea" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
              <path d="M30 12 H41 C42.1 12 43 12.9 43 14 V22 C43 23.1 42.1 24 41 24 H36 L33 27 V24 H30 C28.9 24 28 23.1 28 22 V14 C28 12.9 28.9 12 30 12Z" fill="#d8323c"/>
              <circle cx="33" cy="18" r="1.4" fill="#eaebea"/>
              <circle cx="37.5" cy="18" r="1.4" fill="#eaebea" fillOpacity="0.65"/>
              <circle cx="42" cy="18" r="1.4" fill="#eaebea" fillOpacity="0.3"/>
            </svg>
            <span className="text-base font-semibold tracking-tight" style={{ color: C.text }}>
              CustomBot
            </span>
          </div>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-7">
            <a href="#how-it-works" className="text-sm transition-opacity hover:opacity-100" style={{ color: C.muted }}>
              How it works
            </a>
            <a href="/pricing" className="text-sm transition-opacity hover:opacity-100" style={{ color: C.muted }}>
              Pricing
            </a>
            {isLoggedIn ? (
              <a
                href="/dashboard"
                className="text-sm font-medium px-4 py-2 rounded-lg transition-opacity hover:opacity-85"
                style={{ background: C.red, color: '#fff' }}
              >
                Go to dashboard
              </a>
            ) : (
              <>
                <a href="/login" className="text-sm transition-opacity hover:opacity-100" style={{ color: C.muted }}>
                  Log in
                </a>
                <a
                  href="/register"
                  className="text-sm font-medium px-4 py-2 rounded-lg transition-opacity hover:opacity-85"
                  style={{ background: C.red, color: '#fff' }}
                >
                  Get started free
                </a>
              </>
            )}
          </nav>

          {/* Mobile menu button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 transition-opacity hover:opacity-80"
            style={{ color: C.muted }}
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {/* Mobile nav */}
        {mobileMenuOpen && (
          <div className="md:hidden px-8 pb-5 pt-2 flex flex-col gap-3" style={{ borderTop: `1px solid ${C.hairline}` }}>
            <a
              href="#how-it-works"
              className="text-sm py-2"
              style={{ color: C.muted }}
              onClick={() => setMobileMenuOpen(false)}
            >
              How it works
            </a>
            <a
              href="/pricing"
              className="text-sm py-2"
              style={{ color: C.muted }}
              onClick={() => setMobileMenuOpen(false)}
            >
              Pricing
            </a>
            {isLoggedIn ? (
              <a
                href="/dashboard"
                className="text-sm font-medium px-4 py-3 rounded-lg text-center mt-1"
                style={{ background: C.red, color: '#fff' }}
                onClick={() => setMobileMenuOpen(false)}
              >
                Go to dashboard
              </a>
            ) : (
              <>
                <a
                  href="/login"
                  className="text-sm py-2"
                  style={{ color: C.muted }}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Log in
                </a>
                <a
                  href="/register"
                  className="text-sm font-medium px-4 py-3 rounded-lg text-center mt-1"
                  style={{ background: C.red, color: '#fff' }}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Get started free
                </a>
              </>
            )}
          </div>
        )}
      </header>

      <main>
        {/* Hero */}
        <section>
          <div className="max-w-7xl mx-auto w-full px-8 md:px-16 pt-28 pb-20 grid md:grid-cols-2 gap-10 items-center">

            {/* Left: copy */}
            <div>
              <p className="text-xs font-semibold tracking-widest uppercase mb-5" style={{ color: C.red }}>
                Website to chatbot
              </p>
              <h1
                className="text-5xl sm:text-6xl md:text-7xl font-normal leading-[1.05] mb-5"
                style={{ letterSpacing: '-0.03em' }}
              >
                Paste a URL.
                <br />
                <strong className="font-bold">Get a chatbot.</strong>
              </h1>
              <p className="text-base leading-relaxed mb-8 max-w-sm" style={{ color: C.muted }}>
                CustomBot crawls your website and builds a chatbot that answers customer questions accurately — no code, no maintenance.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <a
                  href="/register"
                  className="inline-flex items-center gap-2 text-sm font-semibold px-5 py-3 rounded-lg transition-opacity hover:opacity-85"
                  style={{ background: C.red, color: '#fff' }}
                >
                  Create your bot free
                  <ArrowRight size={14} />
                </a>
                <a href="#how-it-works" className="text-sm transition-opacity hover:opacity-80" style={{ color: C.muted }}>
                  See how it works →
                </a>
              </div>
            </div>

            {/* Right: product preview */}
            <div className="rounded-xl overflow-hidden" style={{ background: C.surface, border: `1px solid ${C.hairline}` }}>
              {/* Browser chrome */}
              <div
                className="flex items-center gap-3 px-4 py-3"
                style={{ background: C.raised, borderBottom: `1px solid ${C.hairline}` }}
              >
                <div className="flex gap-1.5">
                  {[0, 1, 2].map(i => (
                    <div key={i} className="w-2.5 h-2.5 rounded-full" style={{ background: C.faint }} />
                  ))}
                </div>
                <div className="flex-1 rounded px-3 py-1 text-xs font-mono" style={{ background: C.bg, color: C.faint }}>
                  acmecorp.com/support
                </div>
              </div>

              {/* Chat messages */}
              <div className="p-4 space-y-2.5">
                <div className="flex justify-start">
                  <div
                    className="rounded-lg rounded-tl-none px-3 py-2.5 text-sm leading-relaxed max-w-[85%]"
                    style={{ background: C.raised, color: C.muted }}
                  >
                    Hi — ask me anything about Acme&apos;s products or pricing.
                  </div>
                </div>
                <div className="flex justify-end">
                  <div
                    className="rounded-lg rounded-tr-none px-3 py-2.5 text-sm leading-relaxed max-w-[75%]"
                    style={{ background: C.redDim, color: C.text }}
                  >
                    What&apos;s the return policy?
                  </div>
                </div>
                <div className="flex justify-start">
                  <div
                    className="rounded-lg rounded-tl-none px-3 py-2.5 text-sm leading-relaxed max-w-[85%]"
                    style={{ background: C.raised, color: C.muted }}
                  >
                    Returns accepted within 30 days, unused, original packaging. Free shipping on returns over $50.
                  </div>
                </div>
                <div className="flex justify-end">
                  <div
                    className="rounded-lg rounded-tr-none px-3 py-2.5 text-sm leading-relaxed max-w-[70%]"
                    style={{ background: C.redDim, color: C.text }}
                  >
                    Do you offer bulk pricing?
                  </div>
                </div>
                <div className="flex justify-start">
                  <div
                    className="rounded-lg rounded-tl-none px-3 py-2.5 text-sm leading-relaxed max-w-[85%]"
                    style={{ background: C.raised, color: C.muted }}
                  >
                    Yes — 10% off for 10+ units, 20% for 50+. Contact sales for custom quotes.
                  </div>
                </div>
              </div>

              {/* Input */}
              <div className="mx-4 mb-4">
                <div
                  className="flex items-center gap-2 px-3 py-2.5 rounded-lg"
                  style={{ background: C.raised, border: `1px solid ${C.hairline}` }}
                >
                  <span className="flex-1 text-xs" style={{ color: 'rgba(234,235,234,0.2)' }}>
                    Ask a question...
                  </span>
                  <div
                    className="w-6 h-6 rounded-md flex items-center justify-center flex-shrink-0"
                    style={{ background: C.red }}
                  >
                    <ArrowRight size={11} color="#fff" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" style={{ borderTop: `1px solid ${C.hairline}` }}>
          <div className="max-w-7xl mx-auto px-8 md:px-16 py-20">
            <p className="text-xs font-semibold tracking-widest uppercase mb-12" style={{ color: C.red }}>
              How it works
            </p>
            <div className="grid md:grid-cols-3 gap-px" style={{ background: C.hairline }}>
              <div className="p-8" style={{ background: C.bg }}>
                <div className="text-3xl font-extrabold mb-4" style={{ color: C.red, letterSpacing: '-0.03em' }}>01</div>
                <div className="flex items-center gap-2 mb-2">
                  <Globe size={14} style={{ color: C.muted }} />
                  <h3 className="text-sm font-semibold">Paste your URL</h3>
                </div>
                <p className="text-sm leading-relaxed" style={{ color: C.muted }}>
                  We crawl your website and extract all the content — pages, FAQs, pricing, everything visible.
                </p>
              </div>
              <div className="p-8" style={{ background: C.bg }}>
                <div className="text-3xl font-extrabold mb-4" style={{ color: C.red, letterSpacing: '-0.03em' }}>02</div>
                <div className="flex items-center gap-2 mb-2">
                  <MessageSquare size={14} style={{ color: C.muted }} />
                  <h3 className="text-sm font-semibold">Bot goes live in ~3 min</h3>
                </div>
                <p className="text-sm leading-relaxed" style={{ color: C.muted }}>
                  Your chatbot is ready to embed or share. It only answers from your content — no hallucinations.
                </p>
              </div>
              <div className="p-8" style={{ background: C.bg }}>
                <div className="text-3xl font-extrabold mb-4" style={{ color: C.red, letterSpacing: '-0.03em' }}>03</div>
                <div className="flex items-center gap-2 mb-2">
                  <RefreshCw size={14} style={{ color: C.muted }} />
                  <h3 className="text-sm font-semibold">Retrain in one click</h3>
                </div>
                <p className="text-sm leading-relaxed" style={{ color: C.muted }}>
                  Site updated? Hit retrain. Your bot stays current without rebuilding from scratch.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section style={{ borderTop: `1px solid ${C.hairline}` }}>
          <div className="max-w-7xl mx-auto px-8 md:px-16 py-28 text-center">
            <h2
              className="text-3xl sm:text-4xl font-normal mb-4"
              style={{ letterSpacing: '-0.025em' }}
            >
              Stop answering the same questions.
              <br />
              <strong className="font-bold">Let your bot handle them.</strong>
            </h2>
            <p className="text-sm mb-8" style={{ color: C.muted }}>
              Free to start. No credit card required.
            </p>
            <a
              href="/register"
              className="inline-flex items-center gap-2 text-sm font-semibold px-6 py-3.5 rounded-lg transition-opacity hover:opacity-85"
              style={{ background: C.red, color: '#fff' }}
            >
              Create your bot free
              <ArrowRight size={14} />
            </a>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer style={{ borderTop: `1px solid ${C.hairline}` }}>
        <div className="max-w-7xl mx-auto px-8 md:px-16 py-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <span className="text-sm font-semibold" style={{ color: C.text }}>CustomBot</span>
          <p className="text-xs" style={{ color: C.faint }}>© 2026 CustomBot. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <a href="/privacy" className="text-xs transition-opacity hover:opacity-80" style={{ color: C.muted }}>Privacy</a>
            <a href="/pricing" className="text-xs transition-opacity hover:opacity-80" style={{ color: C.muted }}>Pricing</a>
            <a href="/contact" className="text-xs transition-opacity hover:opacity-80" style={{ color: C.muted }}>Contact</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

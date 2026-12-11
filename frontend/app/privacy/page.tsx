import Link from 'next/link';

const C = {
  bg: '#0c0e0c',
  surface: '#161918',
  hairline: 'rgba(234,235,234,0.08)',
  text: '#eaebea',
  muted: 'rgba(234,235,234,0.45)',
  faint: 'rgba(234,235,234,0.18)',
  red: '#d8323c',
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen" style={{ background: C.bg, color: C.text }}>
      <header style={{ borderBottom: `1px solid ${C.hairline}` }}>
        <div className="max-w-7xl mx-auto px-6 py-4">
          <Link href="/" className="text-lg font-bold" style={{ letterSpacing: '-0.02em' }}>
            <span style={{ color: C.text }}>Custom</span><span style={{ color: C.red }}>Bot</span>
          </Link>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-16">
        <h1 className="text-4xl font-bold mb-2" style={{ letterSpacing: '-0.03em' }}>Privacy Policy</h1>
        <p className="text-sm mb-12" style={{ color: C.faint }}>Last updated: July 2026</p>

        <div className="space-y-10 text-sm leading-relaxed" style={{ color: C.muted }}>
          <section>
            <h2 className="text-base font-semibold mb-3" style={{ color: C.text }}>1. Information We Collect</h2>
            <p>
              When you register, we collect your name and email address. When you create a chatbot, we
              store the website URL you provide and the content we crawl from it to power your bot.
              We also log chat conversations to improve response quality and for debugging.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold mb-3" style={{ color: C.text }}>2. How We Use Your Information</h2>
            <ul className="list-disc list-inside space-y-2">
              <li>To create and manage your account</li>
              <li>To build and operate your AI chatbot</li>
              <li>To send important service-related emails (e.g., account changes)</li>
              <li>To improve the platform and fix issues</li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-semibold mb-3" style={{ color: C.text }}>3. Data Storage</h2>
            <p>
              Your account data is stored in a secure PostgreSQL database hosted on Neon. Chatbot
              knowledge (vector embeddings) is stored in Qdrant. Uploaded logos are stored on
              Cloudinary. We do not sell your data to third parties.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold mb-3" style={{ color: C.text }}>4. Cookies</h2>
            <p>
              We use a JWT token stored in your browser's localStorage to keep you logged in.
              We do not use tracking cookies or third-party analytics at this time.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold mb-3" style={{ color: C.text }}>5. Data Deletion</h2>
            <p>
              You can delete your bots at any time from the dashboard. To delete your account and
              all associated data, contact us at{' '}
              <a href="mailto:vivekpraja007@gmail.com" style={{ color: C.red }}>
                vivekpraja007@gmail.com
              </a>.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold mb-3" style={{ color: C.text }}>6. Contact</h2>
            <p>
              For any privacy-related questions, reach us at{' '}
              <a href="mailto:vivekpraja007@gmail.com" style={{ color: C.red }}>
                vivekpraja007@gmail.com
              </a>.
            </p>
          </section>
        </div>
      </main>

      <footer style={{ borderTop: `1px solid ${C.hairline}` }}>
        <div className="max-w-7xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-sm" style={{ color: C.faint }}>© 2026 CustomBot. All rights reserved.</p>
          <div className="flex gap-6 text-sm">
            <Link href="/pricing" style={{ color: C.muted }}>Pricing</Link>
            <Link href="/contact" style={{ color: C.muted }}>Contact</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

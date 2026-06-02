import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'Privacy Policy for ChessClear — how we handle your data.',
}

export default function PrivacyPolicyPage() {
  return (
    <main className="flex-1 min-h-0 w-full overflow-y-auto bg-background">
      <div className="max-w-3xl mx-auto px-6 py-12 sm:py-16">
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-foreground mb-2">Privacy Policy</h1>
        <p className="text-foregroundGrey text-sm mb-10">Last updated: May 2025</p>

        <div className="space-y-8 text-foregroundGrey leading-relaxed">
          <section>
            <h2 className="font-display text-2xl font-bold text-foreground mb-3">Overview</h2>
            <p>
              ChessClear (&ldquo;we&rdquo;, &ldquo;us&rdquo;, &ldquo;our&rdquo;) is committed to protecting your privacy. This Privacy Policy explains what information we collect, how we use it, and your rights regarding that information. By using ChessClear, you agree to the practices described in this policy.
            </p>
          </section>

          <section>
            <h2 className="font-display text-2xl font-bold text-foreground mb-3">Information We Do Not Collect</h2>
            <p className="mb-3">
              ChessClear is designed with privacy as a core principle. We do <strong className="text-foreground">not</strong>:
            </p>
            <ul className="space-y-2 list-none pl-0">
              {[
                'Require you to create an account or provide personal information',
                'Store your chess game history on our servers',
                'Sell, rent, or share your data with third parties for advertising',
                'Track your individual moves or gameplay sessions on our backend',
              ].map((item, i) => (
                <li key={i} className="flex gap-2">
                  <span className="text-accent shrink-0">✗</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="font-display text-2xl font-bold text-foreground mb-3">Information We May Collect</h2>

            <h3 className="font-bold text-foreground mb-2">Analytics Data</h3>
            <p className="mb-4">
              We use Google Analytics to understand how visitors use our site in aggregate. This includes pages visited, time on site, browser type, and general geographic location (country/region level). This data is anonymized and used solely to improve the platform. You can opt out using browser extensions such as the{' '}
              <a href="https://tools.google.com/dlpage/gaoptout" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">Google Analytics Opt-out Browser Add-on</a>.
            </p>

            <h3 className="font-bold text-foreground mb-2">Local Storage</h3>
            <p className="mb-4">
              Your settings and preferences (board theme, piece style, engine settings) are saved in your browser&apos;s local storage. This data never leaves your device and is not accessible by us.
            </p>

            <h3 className="font-bold text-foreground mb-2">Third-Party Chess Platforms</h3>
            <p>
              When you choose to import games from Chess.com or Lichess by entering your username, we make requests to those platforms&apos; public APIs on your behalf. We do not store your username or game data on our servers beyond the current session.
            </p>
          </section>

          <section>
            <h2 className="font-display text-2xl font-bold text-foreground mb-3">Cookies</h2>
            <p>
              ChessClear does not use tracking cookies. Google Analytics may set cookies to distinguish visitors; these are subject to{' '}
              <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">Google&apos;s Privacy Policy</a>.
            </p>
          </section>

          <section>
            <h2 className="font-display text-2xl font-bold text-foreground mb-3">Children&apos;s Privacy</h2>
            <p>
              ChessClear is not directed at children under 13. We do not knowingly collect personal information from children under 13. If you believe a child has provided us with personal information, please contact us and we will delete it promptly.
            </p>
          </section>

          <section>
            <h2 className="font-display text-2xl font-bold text-foreground mb-3">Changes to This Policy</h2>
            <p>
              We may update this Privacy Policy from time to time. Changes will be posted on this page with an updated date. Continued use of ChessClear after changes constitutes acceptance of the updated policy.
            </p>
          </section>

          <section>
            <h2 className="font-display text-2xl font-bold text-foreground mb-3">Contact</h2>
            <p>
              If you have questions about this Privacy Policy, please visit our{' '}
              <Link href="/contact" className="text-accent hover:underline">contact page</Link>.
            </p>
          </section>
        </div>

        <div className="mt-12 pt-8 border-t border-border flex flex-wrap gap-4 text-xs text-foregroundGrey">
          <Link href="/" className="hover:text-foregroundHighlighted transition-colors">← Home</Link>
          <Link href="/about" className="hover:text-foregroundHighlighted transition-colors">About</Link>
          <Link href="/terms" className="hover:text-foregroundHighlighted transition-colors">Terms &amp; Conditions</Link>
          <Link href="/contact" className="hover:text-foregroundHighlighted transition-colors">Contact</Link>
        </div>
      </div>
    </main>
  )
}

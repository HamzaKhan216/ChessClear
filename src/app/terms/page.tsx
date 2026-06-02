import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Terms & Conditions',
  description: 'Terms and Conditions for using ChessClear chess analysis platform.',
}

export default function TermsPage() {
  return (
    <main className="flex-1 min-h-0 w-full overflow-y-auto bg-background">
      <div className="max-w-3xl mx-auto px-6 py-12 sm:py-16">
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-foreground mb-2">Terms &amp; Conditions</h1>
        <p className="text-foregroundGrey text-sm mb-10">Last updated: May 2025</p>

        <div className="space-y-8 text-foregroundGrey leading-relaxed">
          <section>
            <h2 className="font-display text-2xl font-bold text-foreground mb-3">Acceptance of Terms</h2>
            <p>
              By accessing or using ChessClear (&ldquo;the Service&rdquo;), you agree to be bound by these Terms and Conditions. If you do not agree with any part of these terms, please discontinue use of the Service.
            </p>
          </section>

          <section>
            <h2 className="font-display text-2xl font-bold text-foreground mb-3">Use of the Service</h2>
            <p className="mb-3">ChessClear is provided free of charge for personal, non-commercial use. You agree to:</p>
            <ul className="space-y-2 list-none pl-0">
              {[
                'Use the Service only for lawful purposes',
                'Not attempt to disrupt, overload, or reverse-engineer the Service',
                'Not use automated bots or scripts to excessively query the Service',
                'Respect the terms of third-party services (Chess.com, Lichess) when importing games',
              ].map((item, i) => (
                <li key={i} className="flex gap-2">
                  <span className="text-accent shrink-0 mt-0.5">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="font-display text-2xl font-bold text-foreground mb-3">Intellectual Property</h2>
            <p className="mb-3">
              ChessClear source code is open-source. The platform design, branding, and original content are the property of ChessClear. Third-party components used by the Service (Stockfish, chess pieces, sounds) are subject to their respective open-source licenses — see our{' '}
              <Link href="/attributions" className="text-accent hover:underline">Attributions page</Link> for details.
            </p>
            <p>
              Chess game data imported from Chess.com or Lichess remains the property of those respective platforms and their users.
            </p>
          </section>

          <section>
            <h2 className="font-display text-2xl font-bold text-foreground mb-3">Disclaimer of Warranties</h2>
            <p>
              ChessClear is provided &ldquo;as is&rdquo; without warranty of any kind, express or implied. We do not guarantee that the Service will be uninterrupted, error-free, or that analysis results will be perfectly accurate. Chess engine evaluations are provided for educational and improvement purposes only.
            </p>
          </section>

          <section>
            <h2 className="font-display text-2xl font-bold text-foreground mb-3">Limitation of Liability</h2>
            <p>
              To the fullest extent permitted by law, ChessClear shall not be liable for any indirect, incidental, special, consequential, or punitive damages arising from your use of or inability to use the Service, even if we have been advised of the possibility of such damages.
            </p>
          </section>

          <section>
            <h2 className="font-display text-2xl font-bold text-foreground mb-3">Third-Party Services</h2>
            <p>
              ChessClear integrates with third-party services including Chess.com, Lichess, and Google Analytics. Use of these services is subject to their respective terms of service and privacy policies. We are not responsible for the content or practices of these third parties.
            </p>
          </section>

          <section>
            <h2 className="font-display text-2xl font-bold text-foreground mb-3">Changes to Terms</h2>
            <p>
              We reserve the right to modify these Terms at any time. Changes will be posted on this page with an updated date. Continued use of the Service after changes are posted constitutes your acceptance of the revised Terms.
            </p>
          </section>

          <section>
            <h2 className="font-display text-2xl font-bold text-foreground mb-3">Governing Law</h2>
            <p>
              These Terms shall be governed by and construed in accordance with applicable law. Any disputes will be resolved in the appropriate courts of jurisdiction.
            </p>
          </section>

          <section>
            <h2 className="font-display text-2xl font-bold text-foreground mb-3">Contact</h2>
            <p>
              For questions about these Terms, please visit our{' '}
              <Link href="/contact" className="text-accent hover:underline">contact page</Link>.
            </p>
          </section>
        </div>

        <div className="mt-12 pt-8 border-t border-border flex flex-wrap gap-4 text-xs text-foregroundGrey">
          <Link href="/" className="hover:text-foregroundHighlighted transition-colors">← Home</Link>
          <Link href="/about" className="hover:text-foregroundHighlighted transition-colors">About</Link>
          <Link href="/privacy-policy" className="hover:text-foregroundHighlighted transition-colors">Privacy Policy</Link>
          <Link href="/contact" className="hover:text-foregroundHighlighted transition-colors">Contact</Link>
        </div>
      </div>
    </main>
  )
}

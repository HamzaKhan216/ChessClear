import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Contact Us',
  description: 'Get in touch with ChessClear team — report bugs, request features, or ask questions.',
}

export default function ContactPage() {
  return (
    <main className="flex-1 min-h-0 w-full overflow-y-auto bg-background">
      <div className="max-w-3xl mx-auto px-6 py-12 sm:py-16">
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-foreground mb-4">Contact Us</h1>
        <p className="text-foregroundGrey text-lg mb-10 leading-relaxed">
          Have a question, found a bug, or want to suggest a feature? We&apos;d love to hear from you.
        </p>

        <div className="space-y-5">
          {/* GitHub Issues */}
          <div className="group flex items-start gap-5 bg-backgroundBox border border-border rounded-borderRoundness p-6">
            <div className="shrink-0 w-10 h-10 flex items-center justify-center text-2xl">
              <svg viewBox="0 0 24 24" className="w-7 h-7 fill-foregroundGrey" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0 1 12 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z" />
              </svg>
            </div>
            <div>
              <div className="font-bold text-foreground mb-1">Report a Bug or Request a Feature</div>
              <div className="text-foregroundGrey text-sm leading-relaxed">
                Open an issue on our GitHub repository. This is the fastest way to get your feedback seen and tracked by the team. Find the link in the footer of our repository.
              </div>
            </div>
          </div>

          {/* Email */}
          <div className="flex items-start gap-5 bg-backgroundBox border border-border rounded-borderRoundness p-6">
            <div className="shrink-0 w-10 h-10 flex items-center justify-center text-2xl">
              <svg viewBox="0 0 24 24" className="w-7 h-7 fill-foregroundGrey" xmlns="http://www.w3.org/2000/svg">
                <path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4-8 5-8-5V6l8 5 8-5v2z" />
              </svg>
            </div>
            <div>
              <div className="font-bold text-foreground mb-1">Email</div>
              <div className="text-foregroundGrey text-sm leading-relaxed mb-2">
                For other inquiries — partnerships, press, or anything not suited for GitHub — you can reach us by email.
              </div>
              <a href="mailto:hello@chessclear.com" className="text-accent hover:underline text-sm font-mono">
                hello@chessclear.com
              </a>
            </div>
          </div>

          {/* Response time note */}
          <div className="bg-backgroundBox/50 border border-border/50 rounded-borderRoundness p-5 text-foregroundGrey text-sm leading-relaxed">
            <strong className="text-foreground">Response times:</strong> GitHub issues are monitored regularly and typically receive a response within a few days. Email responses may take longer. For urgent bugs affecting your experience, GitHub is the best channel.
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-border flex flex-wrap gap-4 text-xs text-foregroundGrey">
          <Link href="/" className="hover:text-foregroundHighlighted transition-colors">← Home</Link>
          <Link href="/about" className="hover:text-foregroundHighlighted transition-colors">About</Link>
          <Link href="/privacy-policy" className="hover:text-foregroundHighlighted transition-colors">Privacy Policy</Link>
          <Link href="/terms" className="hover:text-foregroundHighlighted transition-colors">Terms &amp; Conditions</Link>
        </div>
      </div>
    </main>
  )
}

import BoardMenu from "@/components/boardMenu/boardMenu"
import Game from "@/components/game/game"
import Menu from "@/components/menu/menu"
import AnalyzeContextProvider from "@/context/analyze"
import GameButtons from "@/components/menu/analysis/gameButtons"
import MobileScrollToButtons from "@/components/mobileScrollToButtons"

const FAQ = [
  {
    q: 'How does the chess analysis work?',
    a: 'ChessClear uses Stockfish 18 running as a WebAssembly module directly in your browser. Every position is evaluated to a fixed depth and each move is classified based on how it compares to the engine\'s top recommendation. No data is sent to any server — all computation happens locally on your device.',
  },
  {
    q: 'How do I import my Chess.com or Lichess games?',
    a: 'Click the import option in the menu panel, select your platform (Chess.com or Lichess), and enter your username. Your recent games will be fetched from the platform\'s public API and loaded instantly. You can also paste any PGN directly to analyze a specific game.',
  },
  {
    q: 'What do move annotations like Brilliant and Blunder mean?',
    a: 'Annotations describe how a move compares to Stockfish\'s top recommendation. Brilliant (!!) marks a deeply unexpected tactical resource — often a sacrifice or highly non-obvious move. Blunder (???) marks a move that significantly worsens your position. The full scale is: Brilliant, Great, Best, Good, Inaccuracy, Mistake, and Blunder.',
  },
  {
    q: 'What is the accuracy score?',
    a: 'Accuracy is a percentage measuring how closely each player\'s moves matched the engine\'s top recommendations throughout the game. 100% means every move was the best possible. In practice, even grandmasters rarely exceed 95–98% — scores above 80% indicate a strong game for most club players.',
  },
  {
    q: 'Can I explore alternative moves and lines?',
    a: 'Yes. For any position in the game, Stockfish suggests top alternative moves so you can see how the game could have unfolded with different play. Use the move list to navigate the game freely and explore variations at any point.',
  },
  {
    q: 'Is my game data private?',
    a: 'Yes. ChessClear processes all analysis entirely in your browser using a local WebAssembly build of Stockfish. No game data is stored on our servers or transmitted anywhere. Your games stay on your device.',
  },
]

export default function AnalyzePage() {
  return (
    <main className="flex flex-col h-full w-full overflow-x-hidden overflow-y-auto select-none">
      {/* ── Game Section — fills the initial viewport on desktop, content-height on mobile ── */}
      <div className="flex-shrink-0 h-auto vertical:h-full flex flex-col vertical:flex-row vertical:p-4 px-0 py-2 vertical:gap-2 gap-4 items-center vertical:justify-center w-full">
        <MobileScrollToButtons />
        <AnalyzeContextProvider>
          <div className="h-auto vertical:h-full flex navTop:flex-row flex-col vertical:gap-[10px] gap-[6px] w-min">
            <Game />
            <BoardMenu />
            <div id="mobile-game-buttons" className="bg-backgroundBox flex-row justify-center rounded-borderRoundness w-full navTop:hidden flex h-12">
              <div className="max-w-[500px] w-full flex flex-row justify-center scale-75">
                <GameButtons />
              </div>
            </div>
          </div>
          <Menu />
        </AnalyzeContextProvider>
      </div>

      {/* ── SEO Content — visible below the fold ── */}
      <div className="w-full max-w-4xl mx-auto px-6 flex flex-col gap-0">

        {/* About Section */}
        <section className="border-t border-border pt-12">
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-foreground mb-6">
            Analyze Your Chess Games with Stockfish
          </h2>
          <div className="prose prose-invert max-w-none space-y-4 text-foregroundGrey leading-relaxed text-base sm:text-[0.95rem]">
            <p>
              ChessClear&apos;s game analysis tool gives you access to the same engine used by grandmasters and top chess trainers. Powered by Stockfish 18 — the world&apos;s strongest open-source chess engine — the analyzer evaluates every position in your game and classifies each move with precise, expert-level annotations. Whether you are a beginner reviewing your first games or an experienced player preparing for competition, post-game analysis is the fastest path to improvement.
            </p>
            <h3 className="font-display text-xl font-bold text-foreground pt-2">Move-by-Move Annotations and Explanations</h3>
            <p>
              Every move receives a label that tells you exactly what kind of decision it was: <strong className="text-foreground">Brilliant (!!)</strong> for a deeply unexpected tactical resource; <strong className="text-foreground">Great (!)</strong> for a strong, non-obvious improvement; <strong className="text-foreground">Best</strong> for the engine&apos;s top choice; <strong className="text-foreground">Good</strong> for a solid move with no downside; <strong className="text-foreground">Inaccuracy (?)</strong> for a move that concedes some edge; <strong className="text-foreground">Mistake (??)</strong> for a significant error; and <strong className="text-foreground">Blunder (???)</strong> for a move that loses material or a decisive advantage. Each annotation is explained so you understand not just what the best move was, but why it was stronger.
            </p>
            <h3 className="font-display text-xl font-bold text-foreground pt-2">Import from Chess.com, Lichess, or Any PGN</h3>
            <p>
              Analyze any game in seconds. Enter your Chess.com or Lichess username to import your recent games directly from the platform — no authentication or account creation required. Alternatively, paste any PGN to analyze a specific game from any source: tournament games, famous historical games, or games shared by a friend. The import is instant and works entirely in your browser.
            </p>
            <h3 className="font-display text-xl font-bold text-foreground pt-2">Evaluation Bar, Accuracy Scores, and Alternative Lines</h3>
            <p>
              A real-time evaluation bar tracks the shift in advantage across every move, expressed in centipawns so you can see exactly how much each decision cost or gained. Accuracy scores for both players give you a clear summary of overall game quality — a single number that reflects how closely each player matched the engine&apos;s recommendations. For any position, you can explore Stockfish&apos;s suggested alternatives and step through variations to see how the game could have unfolded with different play.
            </p>
            <h3 className="font-display text-xl font-bold text-foreground pt-2">Free, Private, and Runs Entirely in Your Browser</h3>
            <p>
              Unlike cloud-based analysis tools, ChessClear runs Stockfish directly in your browser as a WebAssembly module. Your games are never uploaded to a server, never stored in a database, and never shared. Analysis is completely private, completely free, and requires no account. Open the page and start analyzing immediately.
            </p>
          </div>
        </section>

        {/* FAQ Section */}
        <section className="border-t border-border pt-12 pb-12 mt-12">
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-foreground mb-8">
            Frequently Asked Questions
          </h2>
          <div className="space-y-4">
            {FAQ.map((item, i) => (
              <div key={i} className="card p-5">
                <h3 className="font-bold text-foreground text-base mb-2">{item.q}</h3>
                <p className="text-foregroundGrey text-sm leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        </section>

      </div>
    </main>
  )
}

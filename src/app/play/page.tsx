import BoardMenu from "@/components/boardMenu/boardMenu"
import Game from "@/components/game/game"
import Menu from "@/components/menu/menu"
import AnalyzeContextProvider from "@/context/analyze"
import GameButtons from "@/components/menu/analysis/gameButtons"
import MobileScrollToButtons from "@/components/mobileScrollToButtons"

const FAQ = [
  {
    q: 'What bots are available to play against?',
    a: 'ChessClear offers a range of AI opponents from beginner to grandmaster strength, each with a distinct playing style and difficulty level. You can select a bot based on its strength and personality — from friendly, forgiving beginners to sharp, uncompromising masters.',
  },
  {
    q: 'How do I choose the right bot difficulty?',
    a: 'Start with a bot where roughly half your games are competitive. If you are winning every game easily, step up to a stronger opponent. If you are being crushed before you can think, drop down a level. The goal is a challenge that teaches — not one that overwhelms.',
  },
  {
    q: 'Can I analyze my game after playing a bot?',
    a: 'Yes. When the game ends, you can immediately open the position in the analysis panel and review every move with Stockfish. The post-game analysis shows you where you gained or lost the advantage, which moves were Brilliant or Blunders, and your overall accuracy score.',
  },
  {
    q: 'Do the bots play like real humans or like perfect engines?',
    a: 'Lower-strength bots intentionally play human-like mistakes — they miss tactics, make positional errors, and occasionally blunder. As you climb in strength, bots play increasingly principled chess. The maximum-strength bot uses the full Stockfish engine with no restrictions.',
  },
  {
    q: 'Can I restart or change the bot mid-game?',
    a: 'You can start a new game at any time by selecting a different bot or resetting the current game. You can also choose to play as White or Black before the game begins, letting you practice specific sides of your openings.',
  },
  {
    q: 'Is playing bots free?',
    a: 'Yes — completely free, no account required. You can play as many games as you like against any bot at any time.',
  },
]

export default function PlayPage() {
  return (
    <main className="flex flex-col h-full w-full overflow-x-hidden overflow-y-auto select-none">
      {/* ── Game Section — fills the initial viewport on desktop, content-height on mobile ── */}
      <div className="flex-shrink-0 h-auto vertical:h-full flex flex-col vertical:flex-row vertical:p-4 px-0 py-2 vertical:gap-2 gap-4 items-center vertical:justify-center w-full">
        <MobileScrollToButtons targetId="play-bots-panel" />
        <AnalyzeContextProvider initialPageState="playBots" initialTab="playBots">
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
            Play Chess Against AI Bots at Any Level
          </h2>
          <div className="prose prose-invert max-w-none space-y-4 text-foregroundGrey leading-relaxed text-base sm:text-[0.95rem]">
            <p>
              ChessClear&apos;s bot system gives you an AI opponent perfectly matched to your current skill level. Whether you are just starting out and want a relaxed game or you are pushing your limits against a near-unbeatable grandmaster-strength engine, there is a bot ready for you — instantly, with no wait time, no matchmaking queue, and no account required.
            </p>
            <h3 className="font-display text-xl font-bold text-foreground pt-2">Bots Ranging from Beginner to Grandmaster</h3>
            <p>
              The bot roster covers the full spectrum of chess skill. Beginner bots play natural, human-like mistakes, giving new players a fair challenge without overwhelming them. Intermediate bots create real tactical threats and punish significant errors. Advanced bots play sharp, principled chess comparable to strong club players and tournament competitors. At the top end, maximum-strength bots harness the full power of Stockfish — the world&apos;s strongest chess engine — at grandmaster level.
            </p>
            <h3 className="font-display text-xl font-bold text-foreground pt-2">Play, Then Analyze Your Game Instantly</h3>
            <p>
              After every game, you can switch directly to the analysis panel and review your play with Stockfish. See which moves were your strongest, which were costly mistakes, and how the advantage shifted across every phase of the game. Playing bots and then analyzing is one of the most effective feedback loops in chess improvement — you get to test your ideas and immediately understand where they succeeded or fell short.
            </p>
            <h3 className="font-display text-xl font-bold text-foreground pt-2">Perfect for Openings Practice and Endgame Training</h3>
            <p>
              Bots are ideal for drilling specific positions and game phases. Want to practice a new opening and see how it holds up against precise play? Set a bot to an appropriate strength and keep playing the same opening until it becomes natural. Use lower-strength bots to practice converting won endgames or defending difficult positions. Control the conditions to train exactly what you need.
            </p>
            <h3 className="font-display text-xl font-bold text-foreground pt-2">Free, Private, No Account Required</h3>
            <p>
              Every game is played entirely in your browser. No account is needed, no data is sent to a server, and there is no limit on how many games you can play. Your settings and preferences are saved locally on your device. Just open the app and start playing.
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

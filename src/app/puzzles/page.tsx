'use client';

import React, { useEffect, useState, useRef } from 'react';

const PUZZLES_FAQ = [
  {
    q: 'How does the puzzle rating system work?',
    a: 'Every puzzle has a rating, and your personal puzzle rating starts at 1200. When you solve a puzzle above your current rating, your rating increases. When you fail, it drops slightly. Over many puzzles, your rating converges on your true tactical skill level.',
  },
  {
    q: 'What tactical themes are covered?',
    a: 'ChessClear\'s puzzle library covers dozens of motifs: fork, pin, skewer, discovered attack, back-rank mate, smothered mate, deflection, decoy, remove the defender, interference, zugzwang, endgame technique, and many more. Use the theme filter to drill specific patterns you want to reinforce.',
  },
  {
    q: 'What is Puzzle Rush?',
    a: 'Puzzle Rush (Blitz mode) is a timed challenge where you solve as many puzzles as possible before the clock runs out. It trains speed and accuracy together — exactly the combination you need when a tactic appears with two minutes left on your clock in a real game.',
  },
  {
    q: 'Can I get a hint?',
    a: 'Yes. The Hint button highlights the piece you need to move without revealing the complete solution. Use hints sparingly — working through a difficult position yourself builds stronger pattern recognition than relying on hints immediately.',
  },
  {
    q: 'What happens if I give up on a puzzle?',
    a: 'Clicking Give Up plays out the full solution on the board, move by move. Your streak resets, but watching the correct solution is still valuable for learning the pattern. The goal is to recognize it faster next time.',
  },
  {
    q: 'Does my puzzle progress save?',
    a: 'Yes. Your puzzle rating, streak, and solved history are saved locally in your browser. No account is needed. Your progress persists as long as you use the same browser on the same device.',
  },
];
import Board, { drag } from '@/components/game/board';

import PuzzleFilters from '@/components/puzzle/PuzzleFilters';
import PuzzleStatsView from '@/components/puzzle/PuzzleStats';
import { BoardContainer } from '@/components/game/BoardContainer';
import { PuzzleData, PuzzleStats, getStats, saveStats, fromUCI, isCorrectMove } from '@/utils/puzzle-logic';
import { Chess, Square } from 'chess.js';
import { formatSquare, square } from '@/engine/stockfish';
import { PieceSymbol } from 'chess.js';

const navTop = 516; // From tailwind.config.ts

export default function PuzzlesPage() {
  const [puzzle, setPuzzle] = useState<PuzzleData | null>(null);
  const [puzzleBuffer, setPuzzleBuffer] = useState<PuzzleData[]>([]);
  const [chess, setChess] = useState(new Chess());
  const [currentMoveIndex, setCurrentMoveIndex] = useState(0);
  const [status, setStatus] = useState<'loading' | 'playing' | 'solved' | 'failed' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<PuzzleStats | null>(null);
  const [hasMounted, setHasMounted] = useState(false);
  const [rating, setRating] = useState(1200);
  const [theme, setTheme] = useState<string | null>(null);
  const [flash, setFlash] = useState<'green' | 'red' | null>(null);
  const [drag, setDrag] = useState<drag>({ is: false, id: '' });
  const [animation, setAnimation] = useState(true);

  const [hintSquare, setHintSquare] = useState<Square | null>(null);

  const [move, setMove] = useState<square[]>([]);
  const [forward, setForward] = useState(true);


  const fetchingRef = useRef(false);
  const initialFetchRef = useRef(false);
  const sessionPlayedIdsRef = useRef<string[]>([]);

  useEffect(() => {
    if (!initialFetchRef.current) {
      fetchNewPuzzle();
      initialFetchRef.current = true;
    }
    setStats(getStats());
    setHasMounted(true);
  }, []);

  // Prefetch puzzles in background
  useEffect(() => {
    if (hasMounted && puzzleBuffer.length < 2 && !fetchingRef.current) {
      prefetchPuzzles();
    }
  }, [hasMounted, puzzleBuffer.length]);

  const prefetchPuzzles = async () => {
    if (fetchingRef.current) return;
    fetchingRef.current = true;

    try {
      // Limit excludeIds to recent solves + session played + buffer + current puzzle to reduce URL length and avoid repeats
      const recentSolvedIds = stats?.solvedIds || [];
      const currentId = puzzle ? [puzzle.id] : [];
      const bufferIds = puzzleBuffer.map(p => p.id);
      const combinedExcludes = Array.from(new Set([
        ...recentSolvedIds,
        ...sessionPlayedIdsRef.current,
        ...bufferIds,
        ...currentId
      ])).slice(-200);
      const excludeIds = combinedExcludes.join(',');

      const res = await fetch(`/api/puzzle?rating=${rating}${theme ? `&theme=${theme}` : ''}${excludeIds ? `&excludeIds=${excludeIds}` : ''}`);
      const data: any = await res.json();

      if (!data.error && data.puzzles && Array.isArray(data.puzzles)) {
        setPuzzleBuffer(prev => [...prev, ...data.puzzles]);
      }
    } catch (err) {
      console.error('Failed to prefetch puzzle', err);
    } finally {
      fetchingRef.current = false;
    }
  };

  const fetchNewPuzzle = async (newRating?: number, newTheme?: string | null) => {
    const r = newRating ?? rating;
    const t = newTheme ?? theme;

    // If filters changed, clear buffer and fetch fresh
    if (newRating !== undefined || newTheme !== undefined) {
      setPuzzleBuffer([]);
      setStatus('loading');
    } else if (puzzleBuffer.length > 0) {
      // Use from buffer
      const data = puzzleBuffer[0];
      setPuzzleBuffer(prev => prev.slice(1));
      applyPuzzle(data);
      return;
    } else {
      setStatus('loading');
    }

    setPuzzle(null);
    setHintSquare(null);
    setCurrentMoveIndex(0);
    setFlash(null);
    setMove([]);

    // Limit excludeIds to recent solves + session played + buffer + current puzzle to reduce URL length and avoid repeats
    const recentSolvedIds = stats?.solvedIds || [];
    const currentId = puzzle ? [puzzle.id] : [];
    const bufferIds = puzzleBuffer.map(p => p.id);
    const combinedExcludes = Array.from(new Set([
      ...recentSolvedIds,
      ...sessionPlayedIdsRef.current,
      ...bufferIds,
      ...currentId
    ])).slice(-200);
    const excludeIds = combinedExcludes.join(',');

    try {
      const res = await fetch(`/api/puzzle?rating=${r}${t ? `&theme=${t}` : ''}${excludeIds ? `&excludeIds=${excludeIds}` : ''}`);
      const data: any = await res.json();

      if (data.error) {
        setError(data.error);
        setStatus('error');
        return;
      }

      // Handle batched response
      if (data.puzzles && Array.isArray(data.puzzles) && data.puzzles.length > 0) {
        const firstPuzzle = data.puzzles[0];
        const remainingPuzzles = data.puzzles.slice(1);

        // Store remaining puzzles in buffer for quick access
        if (remainingPuzzles.length > 0) {
          setPuzzleBuffer(remainingPuzzles);
        }

        setError(null);
        applyPuzzle(firstPuzzle);
      } else {
        setError('No puzzles available');
        setStatus('error');
      }

    } catch (err) {
      console.error('Failed to fetch puzzle', err);
      setStatus('error');
    }
  };

  const applyPuzzle = (data: PuzzleData) => {
    if (!sessionPlayedIdsRef.current.includes(data.id)) {
      sessionPlayedIdsRef.current.push(data.id);
    }
    setPuzzle(data);
    const newChess = new Chess(data.fen);
    setChess(newChess);
    setStatus('playing');
    setHintSquare(null);
    setCurrentMoveIndex(0);
    setFlash(null);
    setMove([]);

    setTimeout(() => {
      const { from, to, promotion } = fromUCI(data.opponentMove);
      newChess.move({ from, to, promotion });
      setChess(new Chess(newChess.fen()));
      setMove([formatSquare(from), formatSquare(to)]);
      setAnimation(true);
      setForward(true);
    }, 600);
  };

  const handlePlayerMove = (previousFen: string, movement: { from: string, to: string, promotion?: PieceSymbol }, animation: boolean) => {
    if (status !== 'playing' || !puzzle || !stats) return;

    const expectedUCI = puzzle.solution[currentMoveIndex];
    const isCorrect = isCorrectMove(movement, expectedUCI);

    setHintSquare(null);

    if (isCorrect) {
      const newChess = new Chess(chess.fen());
      newChess.move(movement);
      setChess(newChess);
      setMove([formatSquare(movement.from), formatSquare(movement.to)]);
      setAnimation(animation);
      setForward(true);
      setFlash('green');
      setHintSquare(null);

      setTimeout(() => setFlash(null), 500);

      const nextMoveIndex = currentMoveIndex + 1;

      if (nextMoveIndex >= puzzle.solution.length) {
        setStatus('solved');
        const newStats = {
          ...stats,
          totalSolved: stats.totalSolved + 1,
          totalAttempts: stats.totalAttempts + 1,
          streak: stats.streak + 1,
          solvedIds: [...stats.solvedIds, puzzle.id],
          dailySolvedIds: [...stats.dailySolvedIds, puzzle.id],
          lastSolvedDate: new Date().toISOString()
        };
        setStats(newStats);
        saveStats(newStats);
      } else {
        setCurrentMoveIndex(nextMoveIndex + 1);
        setTimeout(() => {
          const opponentUCI = puzzle.solution[nextMoveIndex];
          const { from, to, promotion } = fromUCI(opponentUCI);
          newChess.move({ from, to, promotion });
          setChess(new Chess(newChess.fen()));
          setMove([formatSquare(from), formatSquare(to)]);
          setAnimation(true);
          setForward(true);
        }, 400);
      }
    } else {
      setFlash('red');
      const newStats = { ...stats, totalAttempts: stats.totalAttempts + 1 };
      setStats(newStats);
      saveStats(newStats);
      setTimeout(() => setFlash(null), 500);
    }
  };

  const handleGiveUp = async () => {
    if (!puzzle || status !== 'playing' || !stats) return;
    setStatus('failed');
    setStats({ ...stats, streak: 0 });

    const tempChess = new Chess(chess.fen());
    for (let i = currentMoveIndex; i < puzzle.solution.length; i++) {
      await new Promise(resolve => setTimeout(resolve, 800));
      const { from, to, promotion } = fromUCI(puzzle.solution[i]);
      tempChess.move({ from, to, promotion });
      setChess(new Chess(tempChess.fen()));
      setMove([formatSquare(from), formatSquare(to)]);
      setAnimation(true);
      setForward(true);
    }
  };

  const handleHint = () => {
    if (!puzzle || status !== 'playing') return;
    const expectedUCI = puzzle.solution[currentMoveIndex];
    const { from } = fromUCI(expectedUCI);
    setHintSquare(from);
  };

  const isWhite = puzzle ? (new Chess(puzzle.fen).turn() === 'b') : true;

  return (
    <main className="flex flex-col h-full w-full overflow-x-hidden overflow-y-auto select-none">
      {/* ── Game Section — fills the initial viewport on desktop, content-height on mobile ── */}
      <div className="flex-shrink-0 h-auto vertical:h-full flex flex-col vertical:flex-row vertical:p-4 p-2 vertical:gap-6 gap-4 items-center vertical:items-stretch vertical:justify-center w-full">

      {status === 'error' && (
        <div className="flex flex-col items-center justify-center w-full h-full">
          <div className="card p-8 shadow-lg flex flex-col items-center gap-4">
            <span className="text-lossRed text-xl font-bold">Failed to load puzzle</span>
            <span className="text-foregroundGrey">{error || 'Unknown error occurred'}</span>
            <button onClick={() => fetchNewPuzzle()} className="btn-primary px-8 py-3">Retry</button>
          </div>
        </div>
      )}

      {status === 'loading' && (
        <div className="flex flex-col items-center justify-center w-full h-full min-h-[600px]">
          <div className="flex flex-col items-center gap-6">
            <div className="w-16 h-16 border-4 border-backgroundBoxBoxHighlighted border-t-transparent rounded-full animate-spin shadow-lg" />
            <span className="text-foregroundGrey font-bold animate-pulse text-lg">Fetching puzzle...</span>
          </div>
        </div>
      )}

      {status !== 'loading' && status !== 'error' && (
        <div className="flex flex-col items-center justify-center gap-4 relative vertical:flex-grow">
          {status === 'solved' && (
            <div className="absolute top-[-50px] z-[100] animate-bounce">
              <span className="bg-winGreen text-white px-6 py-2 rounded-full font-bold text-xl shadow-lg border-2 border-white/20">
                Puzzle Solved!
              </span>
            </div>
          )}

          <BoardContainer
            widthPadding={typeof window !== 'undefined' && window.innerWidth > navTop ? 500 : 40}
            heightPadding={80}
            maxSize={900}
          >
            {(size) => (
              <div className="relative rounded-borderRoundness overflow-hidden shadow-2xl border-4 border-backgroundBox bg-backgroundBox">
                <Board
                  boardSize={size}
                  fen={chess.fen()}
                  nextFen={chess.fen()}
                  move={move}
                  forward={forward}
                  white={isWhite}
                  animation={animation}
                  gameEnded={status === 'solved'}
                  setAnimation={setAnimation}
                  result={status === 'solved' ? (isWhite ? '1-0' : '0-1') : ''}
                  arrows={[]}
                  pushArrow={() => { }}
                  cleanArrows={() => { }}
                  analyzeMove={handlePlayerMove}
                  analyzingMove={false}
                  setMaterialAdvantage={() => { }}
                  drag={drag}
                  setDrag={setDrag}
                  setPlaying={() => { }}
                  showTactics={false}
                  showPins={false}
                  showThreats={false}
                />

                {flash === 'green' && <div className="absolute inset-0 bg-green-500/30 z-[110] pointer-events-none animate-pulse" />}
                {flash === 'red' && <div className="absolute inset-0 bg-red-500/30 z-[110] pointer-events-none animate-pulse" />}

                {hintSquare && (
                  <div
                    className="absolute z-[105] bg-yellow-400/40 rounded-full border-4 border-yellow-400 animate-ping pointer-events-none"
                    style={{
                      width: size / 8,
                      height: size / 8,
                      left: isWhite
                        ? (hintSquare.charCodeAt(0) - 97) * (size / 8)
                        : (7 - (hintSquare.charCodeAt(0) - 97)) * (size / 8),
                      top: isWhite
                        ? (8 - parseInt(hintSquare[1])) * (size / 8)
                        : (parseInt(hintSquare[1]) - 1) * (size / 8),
                    }}
                  />
                )}
              </div>
            )}
          </BoardContainer>

          {puzzle && (
            <div className="flex gap-2 mt-4">
              {puzzle.solution.map((_, i) => (
                <div
                  key={i}
                  className={`w-3 h-3 rounded-full ${i < currentMoveIndex ? 'bg-green-500' : 'bg-gray-600'
                    }`}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {status !== 'loading' && status !== 'error' && (
        <div className="vertical:h-full w-full max-w-[500px] pb-8 vertical:pb-0 vertical:min-h-0 min-h-[600px] select-text bg-backgroundBox rounded-borderRoundness flex flex-col gap-6 overflow-hidden border-border border-[1px] p-6 shadow-xl">

          {puzzle && (
            <div className="flex flex-col gap-4">
              {/* Turn Indicator */}
              <div className={`flex flex-row items-center justify-center gap-6 py-6 px-8 -mx-6 -mt-6 rounded-t-borderRoundness rounded-b-none border-x-0 border-t-0 border-b-[1px] ${isWhite
                  ? 'bg-white border-neutral-200 text-neutral-900'
                  : 'bg-[#454545] border-border text-white'
                }`}>
                <div className={`h-8 w-8 rounded-[4px] border-2 ${isWhite
                    ? 'bg-white border-neutral-300 shadow-sm'
                    : 'bg-[#262522] border-neutral-700'
                  }`} />
                <span className="font-black text-3xl uppercase tracking-wider">
                  {isWhite ? 'White to Move' : 'Black to Move'}
                </span>
              </div>

              <div className="flex justify-between items-center bg-backgroundBoxBox p-4 rounded-borderRoundness border-border border-[1px]">
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-foregroundGrey">PUZZLE RATING</span>
                  <span className="text-3xl font-black text-foreground">{puzzle.rating}</span>
                </div>
                <div className="flex flex-wrap gap-1 justify-end max-w-[200px]">
                  {puzzle.themes.slice(0, 3).map(t => (
                    <span key={t} className="bg-backgroundBoxBoxHover text-foregroundGrey px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider">
                      {t.replace(/_/g, ' ')}
                    </span>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <button
                  onClick={handleHint}
                  disabled={status !== 'playing'}
                  className="btn-secondary py-4"
                >
                  Hint
                </button>
                <button
                  onClick={handleGiveUp}
                  disabled={status !== 'playing'}
                  className="btn-danger py-4"
                >
                  Give Up
                </button>
              </div>

              {(status === 'solved' || status === 'failed') && (
                <button
                  onClick={() => fetchNewPuzzle()}
                  className="btn-primary w-full py-4 text-xl"
                >
                  Next Puzzle
                </button>
              )}
            </div>
          )}

          <div className="h-[1px] bg-border w-full opacity-50" />

          {hasMounted && (
            <PuzzleFilters
              currentRating={rating}
              currentTheme={theme}
              onFilterChange={(r, t) => {
                setRating(r);
                setTheme(t);
                fetchNewPuzzle(r, t);
              }}
            />
          )}

          <div className="h-[1px] bg-border w-full opacity-50" />

          <div className="flex-grow overflow-y-auto pr-1">
            {stats && <PuzzleStatsView stats={stats} />}
          </div>
        </div>
      )}
      </div>{/* end game section */}

      {/* ── SEO Content — visible below the fold ── */}
      <div className="w-full max-w-4xl mx-auto px-6 flex flex-col gap-0">

        {/* About Section */}
        <section className="border-t border-border pt-12">
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-foreground mb-6">
            Chess Tactics Puzzles — Train Your Pattern Recognition
          </h2>
          <div className="prose prose-invert max-w-none space-y-4 text-foregroundGrey leading-relaxed text-base sm:text-[0.95rem]">
            <p>
              Chess tactics are the foundation of improvement at every level. The ability to spot a fork, pin, discovered attack, or back-rank threat in seconds separates players who win material from players who miss it — and that ability is built through repetition. ChessClear&apos;s puzzle system delivers thousands of curated tactical positions sourced from real games, graded by difficulty, and paired with an intelligent rating system that adapts to your current level.
            </p>
            <h3 className="font-display text-xl font-bold text-foreground pt-2">Thousands of Puzzles from Real Games</h3>
            <p>
              Every puzzle in ChessClear&apos;s database comes from an actual game. Positions are real, tactics are genuine, and solutions are verified. Puzzles cover the full range of tactical patterns: forks, pins, skewers, discovered attacks, back-rank mates, smothered mates, deflection, decoy, interference, removal of the defender, zugzwang, and more. Solving puzzles drawn from real games trains the pattern recognition that transfers directly to your own play.
            </p>
            <h3 className="font-display text-xl font-bold text-foreground pt-2">Adaptive Rating System</h3>
            <p>
              ChessClear uses a puzzle rating system where every position has a difficulty rating and your personal rating adjusts with each attempt. Solve a puzzle above your current level and your rating rises. Fail one below your level and it drops slightly. Over time, the system learns your strengths and serves puzzles at exactly the difficulty where improvement happens fastest — challenging enough to require effort, achievable enough to build confidence.
            </p>
            <h3 className="font-display text-xl font-bold text-foreground pt-2">Puzzle Rush — Tactics Under Pressure</h3>
            <p>
              Puzzle Rush (Blitz mode) transforms tactics practice into a timed challenge. A countdown clock runs while a stream of rapid-fire puzzles arrives. Solve as many as you can before time expires. Puzzle Rush trains speed and accuracy together — precisely the skills you need when a combination appears with limited time on your clock in a tournament or blitz game.
            </p>
          </div>
        </section>

        {/* FAQ Section */}
        <section className="border-t border-border pt-12 pb-12 mt-12">
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-foreground mb-8">
            Frequently Asked Questions
          </h2>
          <div className="space-y-4">
            {PUZZLES_FAQ.map((item, i) => (
              <div key={i} className="card p-5">
                <h3 className="font-bold text-foreground text-base mb-2">{item.q}</h3>
                <p className="text-foregroundGrey text-sm leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        </section>

      </div>
    </main>
  );
}

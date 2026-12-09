export const FAQ = [
  {
    q: 'How does the chess analysis work?',
    a: 'ChessClear uses Stockfish 18 running as a WebAssembly module directly in your browser. Every position is evaluated to a fixed depth and each move is classified based on how it compares to the engine\'s top recommendation. No data is sent to any server — all computation happens locally on your device.',
  },
  {
    q: 'How do I import my Chess.com or Lichess games?',
    a: 'Click the import option in the menu panel, select your platform (Chess.com or Lichess), and enter your username. Your recent games will be fetched from the platform\'s public API and loaded instantly. You can also paste any PGN directly, or paste a Chess.com or Lichess game link, to analyze a specific game.',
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

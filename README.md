# Stillboard

A silent, offline Android app for one person. Chess, carrom and poker each have a
computer opponent, a resumable local game and an independent difficulty profile.
No account, internet permission or remote assets are used. The Android system
WebView renders the bundled interface and runs both game engines.

Choose White or Black before each new chess game. The board faces your side,
White moves first, and resuming keeps your choice. Older saved games resume as
White. Chess uses normal legal moves including promotion, en passant and castling.
Carrom is a solo house variant: pocket your colour, then pocket the queen on a
later shot. A pocket of your colour gives another shot unless the striker goes
in. Opposing discs stay pocketed; an early queen returns. Leaving during a shot
restores the board to the start of that shot.

Poker is heads-up fixed-limit Texas Hold'em. Both players start with 200 play
chips, blinds are 5/10, and the bet size doubles on the turn and river.
Win all the chips to pass a level; individual hands do not count as matches.
The computer estimates its chances from its own cards and public information,
never from the player's cards or the actual undealt deck. The in-game Learning
guide covers turn order, bet labels, all-ins and hand rankings with examples.

Levels have no final tier. Only winning and selecting Next level advances your
level; replay, loss and draw keep it. Complexity starts at 5% and is a separate
measure of opponent strength, capped at 100%. Every six human decisions, recent
chess move quality, carrom shot accuracy or poker decisions can shift it by one
percentage point. Early levels limit how hard the opponent can get; moving up
gradually lifts that limit without a sudden difficulty jump. Resuming preserves
learning. Reset returns that table to level 1 and 5% but keeps lifetime totals.
Existing saves retain their old level, complexity and matches.

Build with Gradle 9.3.1, JDK 17+ and Android SDK 36: `gradle assembleDebug`.
Install the debug APK on an authorized device using `gradle installDebug`.
Run engine and progression checks with `node --test tests/games.test.cjs`.

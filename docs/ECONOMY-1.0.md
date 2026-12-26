# Economy 1.0 — local campaign
Approved balance: continued play costs 250 / 350 / 450 coins (third and later offers cap at 450); each existing offer still gives +5 moves. The game dialog and purchase transaction read the same price function. Practice remains free.
 
Daily gifts: 50, 55, 60, 65, 70, 80, 120 coins (500 total); seventh-day 3 crystals unchanged. Existing claimed gifts, streak counters, event and quest receipts, best stars, wallets and progress are retained. Unclaimed future daily gifts use the new schedule; there is no wallet migration.
 
15 minutes of unlimited lives: 400 coins. Full life refill: 300 coins. Both crystal offers and the life recovery rules remain unchanged.
 
First-win rewards and chapter bonuses remain as previously configured (50/100/200 + 10 per new best star, 500 chapter clear). Replays grant only the new best-star increment, not the previous flat 10-coin reward. Daily quests and weekly events retain their limited progress and rewards; island stars, picture collection, mini treasure and owned boosters are unchanged.
 
This overlay targets the local campaign wallet only. It does not modify the separate sandbox cloud wallet, purchase API, or any game-field art, obstacle schedule or level difficulty. The next phase is Level Balance 1.0. No deploy is part of this change.
 
The installer runs after prior overlays and guards every source anchor, adjusts historical assertions for the approved prices, and adds real Economy regression checks with fake persistent storage, purchase/receipt replay, insufficient funds, failed writes, fixed daily totals, and UI pricing bindings.

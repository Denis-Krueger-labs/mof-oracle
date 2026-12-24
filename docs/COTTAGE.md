# The Mothkeeper's Cottage

## Controls

| Action | How |
| --- | --- |
| Greet a moth | Click or tap it. Arrows then Space/Enter; keys 1–5 still pick a perch, although the numbers are no longer drawn |
| Meet the secret couple | Click them in the sky, or press 6 |
| Journal (progress, rarity, facts, secrets) | The book on the table |
| Instructions | The pinned note |
| Forget the collection | Knock on the moon three times within 3 s, or "Forget collection…" in the journal. Both ask first |
| Casements | Click a casement (or the glass while shut). Left and right are independent |

## Visitor timing

All values are in `VISITS` (`src/game/visitors.ts`): lifetime 30–90 s, replacement 2–8 s after a perch empties, 5 s grace for a moth that is pointed at, selected or being caught. Time stands still while a dialog is open or the page is hidden. With reduced motion, moths appear and disappear without flying.

## Decoration

The note hangs on the wall (above the window on phones). Mori sleeps on her own cushioned shelf; the candle stands on the table, away from the paper, and is hidden on phones. The window starts below the fairy lights. Steam, the candle flame and sleeping Mori are CSS frame strips with no timers, and hold still with reduced motion. The candle, moon chart, ivy, shelf and books are hidden where there is no room for them. Moths carry no number or rarity label; rarity is in the journal and on the fact card.

## The tabletop

Objects are placed individually in art pixels (`left` across, `y` for depth) in two uneven groups, with contact shadows painted by `paintRoom` from their measured positions. The candle stays on the far side of the lantern from the journal. Phones get a single tighter arrangement without the candle; short phones keep only the lantern, journal and magnifier.

## The lantern's tenant

A tiny silk moth sits on the lantern. Click, tap, Enter or Space toggles her speech bubble; Escape or moving focus away hides it.

## Odds (changed meaning)

Weights are unchanged (54 / 30 / 12 / 3.8 / 0.2) but now apply to each **arriving** moth, excluding species already outside. There is no reroll, so rare species take much longer than before.

The secret date keeps 3% on page load. It also rolls 0.61% per arriving moth (3% over five), stays 60–90 s, then stays away for at least 10 minutes. A lone rosy maple leaves to join her date.

Simulated with a seeded generator, 300 runs each, nobody catching anything:

| Wait for | Median | Mean |
| --- | --- | --- |
| Legendary (comet) | 84 min | 112 min |
| Secret date | 25 min | 37 min |

Catching frees perches and shortens these.

## Dev dependencies

`npm audit` reported five issues in test tooling, so `vitest` moved from 3 to 4.1 and `jsdom` from 26 to 27. The lockfile was regenerated, which also moved other packages within their allowed ranges (React 19.3).

## Not verified

- Only headless Chromium on Linux: no Firefox, Safari or Opera GX, no real phone, no screen reader, no Windows run.
- The focus and dialog behaviour in unit tests uses jsdom stand-ins.
- With both casements shut the sky cannot be caught by keyboard or pointer, by design.
- The odds table above is a simulation, not play data.

# Coach program builder: rules for every change

The app is one big file (`coach-builder.html`) that runs inside Claude (it uses `window.claude` for storage
when there, and localStorage otherwise). The owner's main problem: **a change in one place silently breaks
something else**. These rules exist to stop that.

## Before any change
1. Run `npm install` (first time) and `npm test`. Note anything already failing, so it is not blamed on the change.
2. Animation or pose change? Read `ANATOMY.md` in the Calisthenics repo (same rules apply here) and follow it.

## While changing
- Change **only** what was asked. No refactoring, renaming, reformatting or "cleanup" of other code.
- Edit small, targeted pieces of the file. Never rewrite or regenerate a large block from memory:
  that is how unrelated features disappear.
- Shared code (`ILLV`, `TD` 3D viewer, `renderAll`, `save` / `flush`, `openModal`) affects many screens.
  If you touch it, say so and test every screen that uses it.
- The page relies on the host's `[hidden]{display:none}`; keep `hidden` working for the pop-up and bars.

## After the change, before committing
1. `npm test`. Everything must pass.
2. Read the "nothing changed by accident" result:
   - `exercise animations` / `exercise library` list exactly which exercises changed.
   - If **only** the requested exercises are listed: `npm run accept` and commit `tests/baseline/` with the change.
   - If anything else is listed: that is a regression. Fix it. Never accept it.
3. A bug fix or a new feature gets a new test in `tests/app.spec.mjs`, so it can never break again unnoticed.
4. The owner corrected an animation? Add the rule to `ANATOMY.md` in the Calisthenics repo.

## Report to the owner (in Hebrew)
End every change with: what changed, which tests ran and passed, which exercises' animations changed,
and anything else that was affected. If nothing else changed, say so explicitly.

## Features that must keep working (each has a test)
- App loads with all 8 exercise groups and the exercise list.
- Search, and the empty-result message.
- New trainee, adding / removing an exercise with +, and both saved after reopening.
- Exercise info pop-up with the 3D animation and its play / pause button.
- Every exercise's texts and animation keyframes (baseline files).

Add a line here, and a test, for every new feature.

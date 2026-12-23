// The heroes move in fixed steps of 1/60 second, however often the display draws. Each frame
// asks the clock how many steps are due: usually one at 60 Hz, none or one at 120 Hz, two at 30.

const STEP = 1000 / 60;
// A long frame catches up by this many steps at most; the rest of the time is dropped.
const MAX_STEPS = 4;

export function stepClock() {
  let last: number | null = null, owed = 0;
  return {
    /** Forget the time since the last frame, so time spent paused is never replayed. */
    restart() { last = null; },
    /** Whole steps due at this frame's timestamp. The first frame after a restart takes one. */
    steps(now: number): number {
      if (last === null) {
        last = now;
        // Start part-way into a step, so small timing wobbles at 60 or 120 Hz don't skip or double one.
        owed = 0.25;
        return 1;
      }
      owed += Math.max(0, now - last) / STEP;
      last = now;
      const due = Math.floor(owed);
      owed -= due;
      return Math.min(due, MAX_STEPS);
    },
  };
}

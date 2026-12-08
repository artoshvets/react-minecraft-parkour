export const marks = ['start', 'cp1', 'cp2', 'finish'];
export const coursePoints = ['lobby', ...marks];

export function blockPosition({ x, y, z }) {
  return [Math.floor(x), Math.floor(y), Math.floor(z)];
}

export function sameBlock(first, second) {
  return first.every((coordinate, axis) => coordinate === second[axis]);
}

export const initial = { phase: 'menu', checkpoint: 0, elapsed: 0 };

export function transition(run, action) {
  switch (action.type) {
    case 'enter':
      return {
        ...initial,
        phase: 'moving',
        destination: 'lobby',
        resume: 'ready',
      };

    case 'arrived':
      return run.phase === 'moving' ? { ...run, phase: run.resume } : run;

    case 'abort':
      return initial;

    case 'sample': {
      if (!['ready', 'running'].includes(run.phase)) return run;

      if (action.fallen)
        return {
          ...run,
          phase: 'moving',
          resume: run.phase,
          destination: run.phase === 'ready' ? 'lobby' : marks[run.checkpoint],
        };

      if (run.phase === 'ready')
        return action.mark === 'start'
          ? { ...run, phase: 'running', started: action.now }
          : run;

      const elapsed = Math.max(run.elapsed, action.now - run.started);
      if (run.checkpoint === 2 && action.mark === 'finish')
        return { ...run, phase: 'finished', elapsed };

      const next = run.checkpoint + 1;
      if (next <= 2 && action.mark === marks[next])
        return { ...run, checkpoint: next, elapsed };

      return Math.floor(elapsed / 100) === Math.floor(run.elapsed / 100)
        ? run
        : { ...run, elapsed };
    }

    default:
      return run;
  }
}

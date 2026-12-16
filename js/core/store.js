// Holds the game state. The interface reads it and sends actions; only the reducer changes it.
export function createStore(reduce, initial) {
  let state = initial;
  const subscribers = new Set();
  const notify = (prev, action) => {
    for (const fn of [...subscribers]) fn(state, prev, action);
  };
  return {
    get: () => state,
    dispatch(action) {
      const prev = state;
      state = reduce(state, action);
      if (state !== prev) notify(prev, action);
    },
    // Swaps in a whole state: a loaded save, a new game, an imported save.
    replace(next) {
      const prev = state;
      state = next;
      notify(prev, { type: 'replace' });
    },
    subscribe(fn) {
      subscribers.add(fn);
      return () => subscribers.delete(fn);
    },
  };
}

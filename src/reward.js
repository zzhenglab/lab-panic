function shuffled(items, random) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}
const choices = [0, 1, 2];
export function learner(random = Math.random) {
  const task = shuffled([...choices], random);
  const values = choices.map(() => [0, 0, 0]);
  const visits = choices.map(() => [0, 0, 0]);
  let previous;
  function sequence() {
    const pattern = Array.from({ length: 4 }, () =>
      shuffled([...choices], random),
    ).flat();
    if (previous && previous.every((x, i) => pattern[i] === x))
      pattern.push(pattern.shift());
    previous = pattern;
    return pattern;
  }
  // A one-step contextual bandit. The policy only sees a symbol and past rewards.
  function choose(symbol) {
    const row = values[symbol];
    const best = Math.max(...row);
    const tied = choices.filter((i) => row[i] === best);
    return tied[Math.floor(random() * tied.length)];
  }
  function teach(symbol, color, reward) {
    const row = values[symbol];
    row[color] += (reward - row[color]) / ++visits[symbol][color];
  }
  return { task, values, visits, sequence, choose, teach };
}

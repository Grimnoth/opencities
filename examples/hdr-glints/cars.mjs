export function nextCar(candidates, lastRoute, seen) {
  if (!candidates.length) throw Error("No moving car in the loaded area.");
  candidates.sort((a, b) => b.score - a.score);
  if (candidates.every(({ i }) => seen.has(i))) seen.clear();
  const unseen = candidates.filter(({ i }) => !seen.has(i));
  const next = unseen.find(({ route }) => route !== lastRoute) ?? unseen[0];
  seen.add(next.i);
  return next.i;
}

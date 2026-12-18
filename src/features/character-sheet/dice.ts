/** Roll `count`d`die` + `bonus`, e.g. roll(1, 20, 9) for a +9 attack. */
export function roll(count: number, die: number, bonus: number): number {
  let total = bonus;
  for (let i = 0; i < count; i++) {
    total += 1 + Math.floor(Math.random() * die);
  }
  return total;
}

/** Integer pass rule (docs/18 section 2): correct * 100 >= total * passPercent. */
export function tablePassed(correct: number, total: number, passPercent = 70): boolean {
  if (!Number.isInteger(correct) || !Number.isInteger(total) || !Number.isInteger(passPercent)) {
    throw new RangeError('correct, total and passPercent must be integers');
  }
  if (total < 3) {
    throw new RangeError(`a table needs at least 3 hands, got ${total}`);
  }
  if (correct < 0 || correct > total) {
    throw new RangeError(`correct must be within [0, ${total}], got ${correct}`);
  }
  if (passPercent < 1 || passPercent > 100) {
    throw new RangeError(`passPercent must be within [1, 100], got ${passPercent}`);
  }
  return correct * 100 >= total * passPercent;
}

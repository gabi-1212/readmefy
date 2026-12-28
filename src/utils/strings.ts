export function compact<T>(
  values: Array<T | undefined | null | false | "">
): T[] {
  return values.filter(Boolean) as T[];
}

export function uniqueSorted(values: string[]): string[] {
  return [...new Set(values)].sort((left, right) => left.localeCompare(right));
}

export function closest(value: string, candidates: string[]): string | null {
  const limit = Math.max(2, Math.floor(value.length / 3));
  const ranked = candidates
    .map((candidate) => ({
      candidate,
      distance: editDistance(value.toLowerCase(), candidate.toLowerCase())
    }))
    .filter(({ distance }) => distance <= limit)
    .sort(
      (left, right) =>
        left.distance - right.distance ||
        left.candidate.localeCompare(right.candidate)
    );

  return (
    ranked[0]?.candidate ??
    candidates.find(
      (candidate) =>
        value.length > 2 &&
        (candidate.startsWith(`${value}:`) || value.startsWith(`${candidate}:`))
    ) ??
    null
  );
}

function editDistance(left: string, right: string): number {
  let previous = Array.from({ length: right.length + 1 }, (_, index) => index);

  for (let row = 1; row <= left.length; row += 1) {
    const current = [row];

    for (let column = 1; column <= right.length; column += 1) {
      current.push(
        Math.min(
          (previous[column] ?? 0) + 1,
          (current[column - 1] ?? 0) + 1,
          (previous[column - 1] ?? 0) +
            (left[row - 1] === right[column - 1] ? 0 : 1)
        )
      );
    }

    previous = current;
  }

  return previous[right.length] ?? 0;
}

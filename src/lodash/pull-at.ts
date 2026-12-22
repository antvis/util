import isArrayLike from './is-array-like';

const splice = Array.prototype.splice;

const pullAt = function pullAt<T>(arr: T[], indexes: number[]): T[] {
  if (!isArrayLike(arr)) {
    return [];
  }
  // Resolve splice offsets before removals change the length or shift positions.
  const positions = indexes
    .map((index) => {
      const start = Math.trunc(index) || 0;
      return start < 0 ? Math.max(0, arr.length + start) : start;
    })
    .sort((a, b) => b - a);
  for (let i = 0; i < positions.length; i++) {
    if (i === 0 || positions[i] !== positions[i - 1]) {
      splice.call(arr, positions[i], 1);
    }
  }
  return arr;
};

export default pullAt;

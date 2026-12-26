function findIndex<T>(arr: T[], predicate: (item: T, idx?: number) => boolean, fromIndex = 0): number {
  const offset = Math.trunc(fromIndex) || 0;
  const start = offset < 0 ? Math.max(arr.length + offset, 0) : offset;
  for (let i = start; i < arr.length; i++) {
    if (predicate(arr[i], i)) {
      // 找到终止循环
      return i;
    }
  }

  return -1;
}

export default findIndex;

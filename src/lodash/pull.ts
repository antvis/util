const pull = function <T>(arr: T[], ...values: any[]): T[] {
  if (!values.length) return arr;

  const excluded = new Set(values);
  // Match indexOf: NaN is never equal to itself, and holes are skipped.
  excluded.delete(NaN);

  let write = 0;
  for (let read = 0; read < arr.length; read++) {
    if (!(read in arr)) {
      if (write !== read) delete arr[write];
    } else {
      const item = arr[read];
      if (excluded.has(item)) continue;
      if (write !== read) arr[write] = item;
    }
    write++;
  }
  if (write !== arr.length) arr.length = write;
  return arr;
};

export default pull;

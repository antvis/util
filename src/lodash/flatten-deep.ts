import isArray from './is-array';

/**
 * Flattens all nested arrays in left-to-right order.
 *
 * @param {Array} arr The array to flatten.
 * @param {Array} result The array to return.
 * @return {Array} Returns the new flattened array.
 * @example
 *
 * flattenDeep([1, [2, [3, [4]], 5]]);  // => [1, 2, 3, 4, 5]
 */
const flattenDeep = function (arr: any[], result: any[] = []): any[] {
  if (!isArray(arr)) {
    result.push(arr);
    return result;
  }

  const stack = [{ items: arr, index: 0 }];
  while (stack.length) {
    const frame = stack[stack.length - 1];
    if (frame.index >= frame.items.length) {
      stack.pop();
      continue;
    }
    const item = frame.items[frame.index];
    frame.index += 1;
    if (isArray(item)) {
      stack.push({ items: item, index: 0 });
    } else {
      result.push(item);
    }
  }
  return result;
};

export default flattenDeep;

import isArray from './is-array';
import isString from './is-string';
import isFunction from './is-function';

export interface ObjectType<T> {
  [key: string]: T;
}

function sortBy<T>(arr: ObjectType<T>[], key: Function): ObjectType<T>[];
function sortBy<T>(arr: ObjectType<T>[], key: string): ObjectType<T>[];
function sortBy<T>(arr: ObjectType<T>[], key: string[]): ObjectType<T>[];

function sortBy<T>(arr: ObjectType<T>[], key: Function | string | string[]): ObjectType<T>[] {
  function compare(left: T, right: T): number {
    if (left > right) return 1;
    if (left < right) return -1;
    return 0;
  }

  let comparer;
  if (isFunction(key)) {
    comparer = (a, b) => compare(key(a), key(b));
  } else {
    let keys = [];
    if (isString(key)) {
      keys.push(key);
    } else if (isArray(key)) {
      keys = key;
    }
    comparer = (a, b) => {
      for (let i = 0; i < keys.length; i += 1) {
        const prop = keys[i];
        const order = compare(a[prop], b[prop]);
        if (order !== 0) return order;
      }
      return 0;
    };
  }

  arr.sort(comparer);
  return arr;
}

export default sortBy;

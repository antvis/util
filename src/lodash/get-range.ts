import isArray from './is-array';

export interface RangeType {
  readonly min: number;
  readonly max: number;
}

const getRange = function (values: number[] | number[][]): RangeType {
  let min = Infinity;
  let max = -Infinity;
  const include = (value: number) => {
    if (!isNaN(value)) {
      min = Math.min(min, value);
      max = Math.max(max, value);
    }
  };

  values.forEach((value) => {
    if (isArray(value)) {
      value.forEach(include);
    } else {
      include(value);
    }
  });

  return min > max ? { min: 0, max: 0 } : { min, max };
};

export default getRange;

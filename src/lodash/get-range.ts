import isArray from './is-array';
import { default as getMax } from './max';
import { default as getMin } from './min';

export interface RangeType {
  readonly min: number;
  readonly max: number;
}

const getRange = function (values: number[] | number[][]): RangeType {
  let flatValues = values as number[];
  if (isArray(values[0])) {
    flatValues = [];
    for (let i = 0; i < values.length; i++) {
      flatValues = flatValues.concat(values[i]);
    }
  }
  // 存在 NaN 时，min,max 判定会出问题
  const filterValues = flatValues.filter((v) => !isNaN(v));
  if (!filterValues.length) {
    // 如果没有数值则直接返回0
    return {
      min: 0,
      max: 0,
    };
  }
  const max = getMax(filterValues);
  const min = getMin(filterValues);
  return {
    min,
    max,
  };
};

export default getRange;

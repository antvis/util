import { describe, expect, test } from 'vitest';
import * as ALL from '../src';

describe('util', () => {
  test('export', () => {
    expect(ALL).toBeDefined();
  });
});

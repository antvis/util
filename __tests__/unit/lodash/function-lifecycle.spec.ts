import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { augment, debounce, extend, getWrapBehavior, memoize, throttle, wrapBehavior } from '../../../src';

describe('prototype and event helpers', () => {
  it('augments a constructor with prototype methods and ordinary source properties', () => {
    function Target() {}
    function Source() {}
    Source.prototype.label = function () {
      return this.name;
    };

    augment(Target, Source, { name: 'target' });
    const instance = new Target();
    expect(instance.label()).toBe('target');
    expect(instance).toBeInstanceOf(Target);
    expect(Source.prototype.name).toBeUndefined();
  });

  it('extends an existing subclass without running the parent constructor', () => {
    const Parent = vi.fn();
    Parent.prototype.parentMethod = () => 'parent';
    function Child() {}
    Child.prototype.childMethod = () => 'child';

    expect(extend(Child, Parent, { override: () => 'override' }, { label: 'child class' })).toBe(Child);
    const child = new Child();
    expect(child).toBeInstanceOf(Parent);
    expect(child.constructor).toBe(Child);
    expect(child.parentMethod()).toBe('parent');
    expect(child.childMethod()).toBe('child');
    expect(child.override()).toBe('override');
    expect(Object.getOwnPropertyDescriptor(Child, 'label').value).toBe('child class');
    expect(Parent).not.toHaveBeenCalled();
  });

  it('creates a new subclass when supplied only a parent and overrides', () => {
    function Parent() {}
    const Child = extend(Parent, { label: 'child' });
    const child = new Child();

    expect(child).toBeInstanceOf(Parent);
    expect(child.label).toBe('child');
    expect(Child.superclass.constructor).toBe(Parent);
  });

  it('returns a stable listener while invoking the current action with its original receiver', () => {
    const first = vi.fn();
    const second = vi.fn();
    const listener = { onChange: first };

    expect(getWrapBehavior(listener, 'onChange')).toBeUndefined();
    const wrapped = wrapBehavior(listener, 'onChange');
    expect(wrapBehavior(listener, 'onChange')).toBe(wrapped);
    expect(getWrapBehavior(listener, 'onChange')).toBe(wrapped);

    const event = new Event('change');
    wrapped(event);
    listener.onChange = second;
    wrapped(event);
    expect(first).toHaveBeenCalledWith(event);
    expect(second).toHaveBeenCalledWith(event);
    expect(first.mock.contexts[0]).toBe(listener);
    expect(second.mock.contexts[0]).toBe(listener);
  });
});

describe('debounce and throttle', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(1000);
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  it('debounces on the trailing edge using the most recent receiver and arguments', () => {
    const effect = vi.fn();
    const debounced = debounce(effect, 20);
    const receiver = {};

    debounced.call({}, 'first');
    vi.advanceTimersByTime(10);
    debounced.call(receiver, 'last', 2);
    vi.advanceTimersByTime(19);
    expect(effect).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(effect.mock.calls).toEqual([['last', 2]]);
    expect(effect.mock.contexts[0]).toBe(receiver);
  });

  it('runs immediately once per quiet period without a trailing call', () => {
    const effect = vi.fn();
    const debounced = debounce(effect, 20, true);

    debounced.call(null, 'first');
    debounced.call(null, 'suppressed');
    expect(effect.mock.calls).toEqual([['first']]);
    vi.advanceTimersByTime(20);
    expect(effect).toHaveBeenCalledTimes(1);
    debounced.call(null, 'next period');
    expect(effect.mock.calls).toEqual([['first'], ['next period']]);
  });

  it('throttles leading and trailing calls and returns the last completed result', () => {
    const effect = vi.fn((value: string) => `[${value}]`);
    const throttled = throttle(effect, 20, undefined);
    const receiver = {};

    expect(throttled('leading')).toBe('[leading]');
    expect(throttled('discarded')).toBe('[leading]');
    expect(throttled.call(receiver, 'trailing')).toBe('[leading]');
    vi.advanceTimersByTime(20);
    expect(effect.mock.calls).toEqual([['leading'], ['trailing']]);
    expect(effect.mock.contexts[1]).toBe(receiver);
    expect(throttled('next')).toBe('[trailing]');
  });

  it('supports trailing-only and leading-only throttling', () => {
    const trailing = vi.fn();
    const leading = vi.fn();
    const trailingOnly = throttle(trailing, 20, { leading: false });
    const leadingOnly = throttle(leading, 20, { trailing: false });

    trailingOnly('first');
    trailingOnly('latest');
    leadingOnly('first');
    leadingOnly('ignored');
    expect(trailing).not.toHaveBeenCalled();
    expect(leading.mock.calls).toEqual([['first']]);
    vi.advanceTimersByTime(20);
    expect(trailing.mock.calls).toEqual([['latest']]);
    expect(leading).toHaveBeenCalledTimes(1);
    trailingOnly('next');
    leadingOnly('next');
    vi.advanceTimersByTime(20);
    expect(trailing.mock.calls).toEqual([['latest'], ['next']]);
    expect(leading.mock.calls).toEqual([['first'], ['next']]);
  });

  it('cancels a pending trailing call and allows the next call to lead', () => {
    const effect = vi.fn();
    const throttled = throttle(effect, 20, {}) as ((value: string) => void) & { cancel(): void };

    throttled('first');
    throttled('cancelled');
    throttled.cancel();
    throttled('after cancel');
    vi.advanceTimersByTime(20);
    expect(effect.mock.calls).toEqual([['first'], ['after cancel']]);
  });

  it('restarts the wait window if the clock moves backwards', () => {
    const effect = vi.fn();
    const throttled = throttle(effect, 20, {});

    throttled('first');
    throttled('pending');
    vi.setSystemTime(500);
    throttled('after time change');
    vi.advanceTimersByTime(20);
    expect(effect.mock.calls).toEqual([['first'], ['after time change']]);
  });
});

describe('memoized function lifecycle', () => {
  it('resolves keys and calls the underlying function with the original receiver', () => {
    const compute = vi.fn(function (value: number) {
      return this.factor * value;
    });
    const resolve = vi.fn(function (value: number) {
      return `${this.factor}:${value}`;
    });
    const cached = memoize(compute, resolve);
    const double = { factor: 2, cached };
    const triple = { factor: 3, cached };

    expect(double.cached(4)).toBe(8);
    expect(triple.cached(4)).toBe(12);
    expect(double.cached(4)).toBe(8);
    expect(resolve.mock.contexts).toEqual([double, triple, double]);
    expect(compute.mock.contexts).toEqual([double, triple]);
  });

  it('keeps a recently reused entry when the oldest entries are displaced', () => {
    const compute = vi.fn((key: string) => key.toUpperCase());
    const cached = memoize(compute, undefined, 1);

    expect([cached('a'), cached('b'), cached('a'), cached('c'), cached('a'), cached('b')]).toEqual([
      'A',
      'B',
      'A',
      'C',
      'A',
      'B',
    ]);
    expect(compute.mock.calls).toEqual([['a'], ['b'], ['c'], ['b']]);
  });

  it('distinguishes cached falsy values from an undefined result', () => {
    const compute = vi.fn((key: string) => (key === 'defined' ? 0 : undefined));
    const cached = memoize(compute);

    expect(cached('defined')).toBe(0);
    expect(cached('defined')).toBe(0);
    expect(cached('undefined')).toBeUndefined();
    expect(cached('undefined')).toBeUndefined();
    expect(compute.mock.calls).toEqual([['defined'], ['undefined'], ['undefined']]);
  });
});

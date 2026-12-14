import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearAnimationFrame, requestAnimationFrame } from '../../../src';

const frameApis = [
  ['requestAnimationFrame', 'cancelAnimationFrame'],
  ['webkitRequestAnimationFrame', 'webkitCancelAnimationFrame'],
  ['mozRequestAnimationFrame', 'mozCancelAnimationFrame'],
  ['msRequestAnimationFrame', 'msCancelAnimationFrame'],
];

describe('animation frame compatibility', () => {
  const descriptors = new Map<string, PropertyDescriptor>();

  function setFrameApi(name: string, value: unknown) {
    Object.defineProperty(window, name, { configurable: true, writable: true, value });
  }

  beforeEach(() => {
    descriptors.clear();
    frameApis.flat().forEach((name) => {
      descriptors.set(name, Object.getOwnPropertyDescriptor(window, name));
      setFrameApi(name, undefined);
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    descriptors.forEach((descriptor, name) => {
      if (descriptor) Object.defineProperty(window, name, descriptor);
      else delete window[name];
    });
  });

  it.each(frameApis)('pairs %s with %s when that is the available platform API', (request, cancel) => {
    const schedule = vi.fn(() => 42);
    const cancelScheduled = vi.fn();
    const callback = vi.fn();
    setFrameApi(request, schedule);
    setFrameApi(cancel, cancelScheduled);

    const id = requestAnimationFrame(callback);
    expect(id).toBe(42);
    expect(schedule).toHaveBeenCalledWith(callback);
    clearAnimationFrame(id);
    expect(cancelScheduled).toHaveBeenCalledWith(id);
    expect(callback).not.toHaveBeenCalled();
  });

  it('falls back to cancellable timers when there is no frame API', () => {
    vi.useFakeTimers();
    const cancelled = vi.fn();
    const active = vi.fn();

    const id = requestAnimationFrame(cancelled);
    requestAnimationFrame(active);
    clearAnimationFrame(id);
    vi.advanceTimersByTime(15);
    expect(active).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(active).toHaveBeenCalledTimes(1);
    expect(cancelled).not.toHaveBeenCalled();
  });
});

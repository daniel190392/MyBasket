// Pins only the clock's date, not its timers: the state decides which list a
// product belongs to from the day on the device, and the sample products are
// dated around a fixed day. `waitFor` and the repository delays keep working.
export function pinTodayTo(now: Date): void {
  beforeAll(() => {
    jest.useFakeTimers({
      now,
      doNotFake: [
        'setTimeout',
        'clearTimeout',
        'setInterval',
        'clearInterval',
        'setImmediate',
        'clearImmediate',
        'nextTick',
        'queueMicrotask',
        'requestAnimationFrame',
        'cancelAnimationFrame',
        'requestIdleCallback',
        'cancelIdleCallback',
        'performance',
      ],
    });
  });
  afterAll(() => {
    jest.useRealTimers();
  });
}

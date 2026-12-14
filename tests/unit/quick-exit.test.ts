/** The quick-exit logic (src/lib/quick-exit.ts): what it clears and when double Escape fires. */
import { describe, expect, it, vi } from 'vitest';
import {
  createDoubleEscapeHandler,
  DOUBLE_ESC_WINDOW_MS,
  onQuickExit,
  quickExit,
} from '../../src/lib/quick-exit';

/** A fake keyboard event. */
const key = (k: string, repeat = false) => ({ key: k, repeat });

describe('quickExit', () => {
  it('clears session storage, wipes memory and replaces the location', () => {
    const order: string[] = [];
    onQuickExit(() => order.push('memory'));
    const target = {
      sessionStorage: { clear: () => order.push('storage') },
      location: { replace: (url: string) => order.push(`replace:${url}`) },
    };
    quickExit(target, 'https://www.ipma.pt/');
    expect(order).toEqual(['memory', 'storage', 'replace:https://www.ipma.pt/']);
  });

  it('still leaves when storage or a wiper throws', () => {
    onQuickExit(() => {
      throw new Error('boom');
    });
    const replace = vi.fn();
    quickExit(
      {
        sessionStorage: {
          clear: () => {
            throw new Error('denied');
          },
        },
        location: { replace },
      },
      'https://www.ipma.pt/',
    );
    expect(replace).toHaveBeenCalledWith('https://www.ipma.pt/');
  });
});

describe('createDoubleEscapeHandler', () => {
  it('triggers on two Escape presses within the window', () => {
    let now = 0;
    const onTrigger = vi.fn();
    const handle = createDoubleEscapeHandler(onTrigger, DOUBLE_ESC_WINDOW_MS, () => now);
    handle(key('Escape'));
    now = 400;
    handle(key('Escape'));
    expect(onTrigger).toHaveBeenCalledOnce();
  });

  it('does not trigger when presses are too far apart', () => {
    let now = 0;
    const onTrigger = vi.fn();
    const handle = createDoubleEscapeHandler(onTrigger, 1000, () => now);
    handle(key('Escape'));
    now = 1500;
    handle(key('Escape'));
    expect(onTrigger).not.toHaveBeenCalled();
  });

  it('ignores other keys and auto-repeat from a held key', () => {
    let now = 0;
    const onTrigger = vi.fn();
    const handle = createDoubleEscapeHandler(onTrigger, 1000, () => now);
    handle(key('Escape'));
    now = 100;
    handle(key('Escape', true));
    handle(key('Enter'));
    expect(onTrigger).not.toHaveBeenCalled();
  });

  it('needs a fresh pair after triggering', () => {
    let now = 0;
    const onTrigger = vi.fn();
    const handle = createDoubleEscapeHandler(onTrigger, 1000, () => now);
    handle(key('Escape'));
    now = 100;
    handle(key('Escape'));
    now = 200;
    handle(key('Escape'));
    expect(onTrigger).toHaveBeenCalledOnce();
  });
});

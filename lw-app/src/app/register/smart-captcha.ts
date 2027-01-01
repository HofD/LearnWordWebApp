interface SmartCaptcha {
  render(element: HTMLElement, options: {
    sitekey: string;
    hl: string;
    callback: (token: string) => void;
  }): number;
  subscribe(id: number, event: 'network-error' | 'javascript-error' | 'token-expired', callback: () => void): void;
  reset(id: number): void;
  destroy(id: number): void;
}

declare global {
  interface Window {
    smartCaptcha?: SmartCaptcha;
    [name: `learnWordCaptchaReady${number}`]: (() => void) | undefined;
  }
}

export class CaptchaLoadError extends Error {
  constructor(readonly reason: 'sdk_timeout' | 'sdk_load' | 'sdk_missing') {
    super(reason);
  }
}

let sequence = 0;
let pending: Promise<SmartCaptcha> | undefined;

// Share one SDK load across SPA navigation. Failed loads are retryable.
export function loadCaptcha(): Promise<SmartCaptcha> {
  if (pending) return pending;
  if (window.smartCaptcha) return Promise.resolve(window.smartCaptcha);

  pending = new Promise<SmartCaptcha>((resolve, reject) => {
    const script = document.createElement('script');
    // A pending request can outlive its script element. Give retries a distinct
    // URL and callback so a late response cannot settle the new promise.
    const callback = `learnWordCaptchaReady${++sequence}` as const;
    const timer = window.setTimeout(() => fail('sdk_timeout'), 15000);
    let settled = false;

    function fail(reason: CaptchaLoadError['reason']) {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      script.remove();
      if (reason === 'sdk_timeout') {
        window[callback] = () => { delete window[callback]; };
      } else {
        delete window[callback];
      }
      pending = undefined;
      reject(new CaptchaLoadError(reason));
    }

    window[callback] = () => {
      if (settled) return;
      if (!window.smartCaptcha) return fail('sdk_missing');
      settled = true;
      window.clearTimeout(timer);
      delete window[callback];
      resolve(window.smartCaptcha);
    };
    script.onerror = () => fail('sdk_load');
    script.async = true;
    script.src = `https://smartcaptcha.cloud.yandex.ru/captcha.js?render=onload&onload=${callback}`;
    document.head.append(script);
  });
  return pending;
}

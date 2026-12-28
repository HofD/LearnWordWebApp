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
    learnWordCaptchaReady?: () => void;
  }
}

let pending: Promise<SmartCaptcha> | undefined;

// Share one SDK load across SPA navigation. Failed loads are retryable.
export function loadCaptcha(): Promise<SmartCaptcha> {
  if (pending) return pending;
  if (window.smartCaptcha) return Promise.resolve(window.smartCaptcha);

  pending = new Promise<SmartCaptcha>((resolve, reject) => {
    const script = document.createElement('script');
    const timer = window.setTimeout(fail, 15000);

    function fail() {
      window.clearTimeout(timer);
      script.remove();
      pending = undefined;
      reject(new Error('SmartCaptcha load failed'));
    }

    window.learnWordCaptchaReady = () => {
      if (!window.smartCaptcha) return fail();
      window.clearTimeout(timer);
      resolve(window.smartCaptcha);
    };
    script.onerror = fail;
    script.async = true;
    script.src = 'https://smartcaptcha.cloud.yandex.ru/captcha.js?render=onload&onload=learnWordCaptchaReady';
    document.head.append(script);
  });
  return pending;
}

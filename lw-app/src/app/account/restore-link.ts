// Capture the one-time fragment before Angular parses it or tracks navigation.
// Never persist it in history.state, browser storage, query params or the DOM.
let pending = '';

export function captureRestoreLink() {
  if (!/^\/restore\/?$/.test(location.pathname)) return;
  pending = new URLSearchParams(location.hash.slice(1)).get('token') ?? '';
  history.replaceState(null, '', '/restore');
}

export function takeRestoreToken(): string {
  const token = pending;
  pending = '';
  return token;
}

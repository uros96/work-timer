/** Talks to the optional browser extension that reads today's log from WTIS. */
type Message = { type: 'wtis:ready' } | { type: 'wtis:result'; log?: string; error?: string };

export function connectWtis(on: { ready: () => void; result: (r: { log?: string; error?: string }) => void }) {
  const listen = (e: MessageEvent<Message>) => {
    if (e.source !== window) return;
    if (e.data?.type === 'wtis:ready') on.ready();
    if (e.data?.type === 'wtis:result') on.result(e.data);
  };
  window.addEventListener('message', listen);
  window.postMessage({ type: 'wtis:hello' }, location.origin);
  return () => window.removeEventListener('message', listen);
}

export function requestImport() {
  window.postMessage({ type: 'wtis:import' }, location.origin);
}

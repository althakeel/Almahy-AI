/**
 * Keeps the dashboard password for the current browser tab only (sessionStorage),
 * so the dashboard server can check it before it forwards a request to OpenAI.
 */
const SESSION_KEY = 'almahy.dashboard.auth.v1';
const PASS_KEY = 'almahy.dashboard.pass.v1';

/**
 * Signed in only when both the flag and the password are present. Sessions started
 * before the password was stored have only the flag, so they are treated as signed out.
 */
export const isSignedIn = (): boolean =>
  typeof window !== 'undefined' &&
  sessionStorage.getItem(SESSION_KEY) === 'ok' &&
  !!sessionStorage.getItem(PASS_KEY);

export function startSession(password: string) {
  sessionStorage.setItem(SESSION_KEY, 'ok');
  sessionStorage.setItem(PASS_KEY, password);
}

export function endSession() {
  sessionStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(PASS_KEY);
}

export const getSessionPassword = (): string => sessionStorage.getItem(PASS_KEY) ?? '';

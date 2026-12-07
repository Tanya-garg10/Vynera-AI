export interface OperatorSession {
  name: string;
  role: string;
  company: string;
  email: string;
  mode: 'demo' | 'local-session';
  signedInAt: string;
}

const SESSION_KEY = 'vynera_operator_session_v1';

export const DEFAULT_DEMO_SESSION: OperatorSession = {
  name: 'Arjun Mehta',
  role: 'Ops Director',
  company: 'Vynera Demo Wholesale',
  email: 'arjun@vynera-demo.in',
  mode: 'demo',
  signedInAt: '2026-12-07T09:00:00.000Z',
};

export function getOperatorSession(): OperatorSession {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return DEFAULT_DEMO_SESSION;
    const parsed = JSON.parse(raw) as Partial<OperatorSession>;
    if (!parsed.name || !parsed.email) return DEFAULT_DEMO_SESSION;
    return {
      ...DEFAULT_DEMO_SESSION,
      ...parsed,
    };
  } catch {
    return DEFAULT_DEMO_SESSION;
  }
}

export function saveOperatorSession(session: OperatorSession): void {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // ignore storage errors
  }
}

export function clearOperatorSession(): void {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}

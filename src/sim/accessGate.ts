export const ACCESS_USERNAME = 'awenkaudico';
export const ACCESS_PASSWORD = 'bebasmerdeka';
export const ACCESS_STORAGE_KEY = 'flow_animation_access_v1';

export interface AccessValidationResult {
  ok: boolean;
  error?: string;
}

/**
 * Simple client-side family access check (requested for private family use).
 * Username matching trims whitespace and ignores letter case for convenience on
 * mobile keyboards; password is matched strictly.
 */
export function validateAccessCredentials(
  usernameInput: string,
  passwordInput: string,
): AccessValidationResult {
  const user = usernameInput.trim();
  const pass = passwordInput;

  if (!user || !pass) {
    return {
      ok: false,
      error: 'Masukkan username dan password dulu ya.',
    };
  }

  if (user.toLowerCase() !== ACCESS_USERNAME.toLowerCase() || pass !== ACCESS_PASSWORD) {
    return {
      ok: false,
      error: 'Username atau password salah, coba lagi ya!',
    };
  }

  return { ok: true };
}

function getStorageSafe(kind: 'local' | 'session'): Storage | null {
  try {
    return kind === 'local' ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

export function isAccessUnlocked(): boolean {
  if (typeof window === 'undefined') return false;
  const local = getStorageSafe('local');
  const session = getStorageSafe('session');
  return (
    local?.getItem(ACCESS_STORAGE_KEY) === 'unlocked' ||
    session?.getItem(ACCESS_STORAGE_KEY) === 'unlocked'
  );
}

export function persistAccessUnlocked(remember: boolean): void {
  const local = getStorageSafe('local');
  const session = getStorageSafe('session');
  if (remember) {
    local?.setItem(ACCESS_STORAGE_KEY, 'unlocked');
    session?.removeItem(ACCESS_STORAGE_KEY);
  } else {
    session?.setItem(ACCESS_STORAGE_KEY, 'unlocked');
    local?.removeItem(ACCESS_STORAGE_KEY);
  }
}

export function clearAccessUnlocked(): void {
  getStorageSafe('local')?.removeItem(ACCESS_STORAGE_KEY);
  getStorageSafe('session')?.removeItem(ACCESS_STORAGE_KEY);
}

const SESSION_KEYS = ["accessToken", "user", "userRole"] as const;
export type SessionKey = (typeof SESSION_KEYS)[number];
const TAB_ID_KEY = "shopdemo:tab-id";
const REMEMBER_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

function getTabId() {
  let tabId = sessionStorage.getItem(TAB_ID_KEY);
  if (!tabId) {
    tabId = crypto.randomUUID();
    sessionStorage.setItem(TAB_ID_KEY, tabId);
  }
  return tabId;
}

function persistentKey(key: SessionKey) {
  return `shopdemo:tab:${getTabId()}:${key}`;
}

function isRemembered() {
  const prefix = `shopdemo:tab:${getTabId()}`;
  const expiresAt = Number(localStorage.getItem(`${prefix}:remember-until`));
  if (!expiresAt || expiresAt <= Date.now()) {
    localStorage.removeItem(`${prefix}:remember-until`);
    for (const key of SESSION_KEYS) localStorage.removeItem(`${prefix}:${key}`);
    return false;
  }
  return true;
}

function migrateLegacySession() {
  if (typeof window === "undefined") return;

  for (const key of SESSION_KEYS) {
    const legacyValue = localStorage.getItem(key);
    if (legacyValue && !sessionStorage.getItem(key)) {
      sessionStorage.setItem(key, legacyValue);
    }
    localStorage.removeItem(key);
  }
}

export function getSessionItem(key: SessionKey) {
  if (typeof window === "undefined") return null;
  migrateLegacySession();
  const sessionValue = sessionStorage.getItem(key);
  if (sessionValue) return sessionValue;
  if (!isRemembered()) return null;

  const rememberedValue = localStorage.getItem(persistentKey(key));
  if (rememberedValue) sessionStorage.setItem(key, rememberedValue);
  return rememberedValue;
}

export function setSessionItem(key: SessionKey, value: string) {
  if (typeof window === "undefined") return;
  migrateLegacySession();
  sessionStorage.setItem(key, value);
  const keyForTab = persistentKey(key);
  if (isRemembered()) localStorage.setItem(keyForTab, value);
  else localStorage.removeItem(keyForTab);
}

export function setRememberSession(remember: boolean) {
  if (typeof window === "undefined") return;
  migrateLegacySession();
  const rememberKey = `shopdemo:tab:${getTabId()}:remember`;
  if (remember) {
    localStorage.setItem(`${rememberKey}-until`, String(Date.now() + REMEMBER_DURATION_MS));
    for (const key of SESSION_KEYS) {
      const value = sessionStorage.getItem(key);
      if (value) localStorage.setItem(persistentKey(key), value);
    }
  } else {
    localStorage.removeItem(`${rememberKey}-until`);
    for (const key of SESSION_KEYS) localStorage.removeItem(persistentKey(key));
  }
}

export function clearSession() {
  if (typeof window === "undefined") return;
  for (const key of SESSION_KEYS) {
    sessionStorage.removeItem(key);
    localStorage.removeItem(persistentKey(key));
  }
  localStorage.removeItem(`shopdemo:tab:${getTabId()}:remember-until`);
}

export const ONLINE_REPO_NAME = 'drink-menu-k7m9p2';
export const ONLINE_LINK_KEY = 'bar7x9k2';
export const ONLINE_BASE_URL = `https://kaissel.github.io/${ONLINE_REPO_NAME}/`;
export const ONLINE_SHARE_URL = `${ONLINE_BASE_URL}?key=${ONLINE_LINK_KEY}`;

const SHARE_SESSION_KEY = 'gf_share_access_ok_v1';

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]', '::1']);

/**
 * Only returns true when opened directly on THIS PC via localhost/127.0.0.1.
 * Any remote origin (GitHub Pages, LAN IP, etc.) is strictly read-only.
 */
export function isLocalEditorHost(hostname?: string, search?: string): boolean {
  const host =
    hostname ?? (typeof window !== 'undefined' ? window.location.hostname : '');
  const query =
    search ?? (typeof window !== 'undefined' ? window.location.search : '');

  if (!LOOPBACK_HOSTS.has(host.toLowerCase())) {
    return false;
  }

  const params = new URLSearchParams(query);
  const preview = params.get('preview');
  if (preview === 'readonly' || preview === 'locked') {
    return false;
  }

  return true;
}

/**
 * Online viewers must arrive with the exact share link (?key=...) to view the read-only catalog.
 * Bare URL visitors without the key see the private link lock screen.
 */
export function hasValidShareLinkAccess(hostname?: string, search?: string): boolean {
  const host =
    hostname ?? (typeof window !== 'undefined' ? window.location.hostname : '');
  const query =
    search ?? (typeof window !== 'undefined' ? window.location.search : '');

  const params = new URLSearchParams(query);
  if (params.get('preview') === 'locked') {
    return false;
  }

  if (isLocalEditorHost(host, query)) {
    return true;
  }

  const keyParam = params.get('key')?.trim();
  if (keyParam === ONLINE_LINK_KEY) {
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(SHARE_SESSION_KEY, '1');
      }
    } catch {
      // ignore storage errors
    }
    return true;
  }

  // Only allow session cache when running in a real browser without explicit test args
  if (hostname === undefined && search === undefined) {
    try {
      if (typeof sessionStorage !== 'undefined') {
        return sessionStorage.getItem(SHARE_SESSION_KEY) === '1';
      }
    } catch {
      return false;
    }
  }

  return false;
}

export function unlockWithKey(inputKey: string): boolean {
  if (inputKey.trim() !== ONLINE_LINK_KEY) {
    return false;
  }
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(SHARE_SESSION_KEY, '1');
    }
  } catch {
    // ignore
  }
  return true;
}

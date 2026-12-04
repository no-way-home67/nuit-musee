const STORAGE_KEY = 'visited-exhibits';

export function getVisited(): string[] {
  try {
    // Anything other than an array of strings (old format, manual edit) would crash `.includes` during render.
    const value: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

export function markVisited(slug: string) {
  try {
    const visited = getVisited();
    if (visited.includes(slug)) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...visited, slug]));
    window.dispatchEvent(new Event('visits-changed'));
  } catch {}
}

export function subscribeVisits(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener('visits-changed', callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('visits-changed', callback);
  };
}

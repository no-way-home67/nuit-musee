const STORAGE_KEY = 'visited-exhibits';

export function getVisited(): string[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as string[];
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

// Carries saved data over from the old storage keys (before the game was renamed).
const RENAMED_KEYS = {
  blockBlastCloneHighScore: 'blockPuzzleHighScore',
  blockBlastCloneSave: 'blockPuzzleSave',
  blockBlastCloneTheme: 'blockPuzzleTheme',
};

try {
  for (const [oldKey, newKey] of Object.entries(RENAMED_KEYS)) {
    const value = localStorage.getItem(oldKey);
    if (value !== null) {
      if (localStorage.getItem(newKey) === null) localStorage.setItem(newKey, value);
      localStorage.removeItem(oldKey);
    }
  }
} catch {
  // localStorage unavailable (e.g. private mode): nothing to migrate
}

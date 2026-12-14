export const THEME_KEY = 'blockPuzzleTheme';

export const THEMES = {
  nature: {
    name: 'Doğa',
    image: 'assets/blocks/nature.png',
    accentColor: '#6b9c4f',
    boardBg: '#132118',
    cellEven: '#1e3826',
    cellOdd: '#1a3121',
  },
  elemental: {
    name: 'Elementer',
    image: 'assets/blocks/elemental.png',
    accentColor: '#ff8c42',
    boardBg: '#171225',
    cellEven: '#251c3c',
    cellOdd: '#201834',
  },
  gemstone: {
    name: 'Değerli Taşlar',
    image: 'assets/blocks/gemstone.png',
    accentColor: '#ab47bc',
    boardBg: '#1a1025',
    cellEven: '#2b1a40',
    cellOdd: '#251636',
  },
  exotic: {
    name: 'Egzotik',
    image: 'assets/blocks/exotic.png',
    accentColor: '#d4a017',
    boardBg: '#151f11',
    cellEven: '#22331a',
    cellOdd: '#1c2b15',
  },
};

export function getActiveTheme() {
  const key = localStorage.getItem(THEME_KEY) || 'nature';
  const theme = THEMES[key] || THEMES.nature;
  return { key, ...theme };
}

export function setActiveTheme(key) {
  if (!THEMES[key]) return;
  localStorage.setItem(THEME_KEY, key);
}

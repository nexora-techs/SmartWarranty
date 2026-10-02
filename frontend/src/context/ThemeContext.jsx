import React, { createContext, useContext, useState, useEffect } from 'react';

const ThemeContext = createContext();

export const ACCENT_COLORS = {
  teal: {
    name: 'Teal Vault',
    primary: '#14b8a6',
    primaryHover: '#0d9488',
    lightBg: 'bg-teal-50',
    lightBorder: 'border-teal-200',
    lightText: 'text-teal-600',
    badge: 'bg-teal-500/10 text-teal-400 border-teal-500/20',
    btn: 'bg-teal-600 hover:bg-teal-500 text-white',
    ring: 'focus:ring-teal-500',
    gradient: 'from-teal-600 to-cyan-500',
    vars: {
      '--color-accent-50': '#f0fdfa',
      '--color-accent-100': '#ccfbf1',
      '--color-accent-500': '#14b8a6',
      '--color-accent-600': '#0d9488',
      '--color-accent-700': '#0f766e',
    }
  },
  indigo: {
    name: 'Indigo Violet',
    primary: '#6366f1',
    primaryHover: '#4f46e5',
    lightBg: 'bg-indigo-50',
    lightBorder: 'border-indigo-200',
    lightText: 'text-indigo-600',
    badge: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
    btn: 'bg-indigo-600 hover:bg-indigo-500 text-white',
    ring: 'focus:ring-indigo-500',
    gradient: 'from-indigo-600 to-violet-600',
    vars: {
      '--color-accent-50': '#eef2ff',
      '--color-accent-100': '#e0e7ff',
      '--color-accent-500': '#6366f1',
      '--color-accent-600': '#4f46e5',
      '--color-accent-700': '#4338ca',
    }
  },
  emerald: {
    name: 'Emerald Mint',
    primary: '#10b981',
    primaryHover: '#059669',
    lightBg: 'bg-emerald-50',
    lightBorder: 'border-emerald-200',
    lightText: 'text-emerald-600',
    badge: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    btn: 'bg-emerald-600 hover:bg-emerald-500 text-white',
    ring: 'focus:ring-emerald-500',
    gradient: 'from-emerald-600 to-teal-600',
    vars: {
      '--color-accent-50': '#ecfdf5',
      '--color-accent-100': '#d1fae5',
      '--color-accent-500': '#10b981',
      '--color-accent-600': '#059669',
      '--color-accent-700': '#047857',
    }
  },
  ocean: {
    name: 'Ocean Cyan',
    primary: '#06b6d4',
    primaryHover: '#0891b2',
    lightBg: 'bg-cyan-50',
    lightBorder: 'border-cyan-200',
    lightText: 'text-cyan-600',
    badge: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
    btn: 'bg-cyan-600 hover:bg-cyan-500 text-white',
    ring: 'focus:ring-cyan-500',
    gradient: 'from-cyan-600 to-blue-600',
    vars: {
      '--color-accent-50': '#ecfeff',
      '--color-accent-100': '#cffafe',
      '--color-accent-500': '#06b6d4',
      '--color-accent-600': '#0891b2',
      '--color-accent-700': '#0e7490',
    }
  },
  sunset: {
    name: 'Sunset Amber',
    primary: '#f59e0b',
    primaryHover: '#d97706',
    lightBg: 'bg-amber-50',
    lightBorder: 'border-amber-200',
    lightText: 'text-amber-600',
    badge: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    btn: 'bg-amber-600 hover:bg-amber-500 text-white',
    ring: 'focus:ring-amber-500',
    gradient: 'from-amber-500 to-orange-600',
    vars: {
      '--color-accent-50': '#fffbeb',
      '--color-accent-100': '#fef3c7',
      '--color-accent-500': '#f59e0b',
      '--color-accent-600': '#d97706',
      '--color-accent-700': '#b45309',
    }
  }
};

export const ThemeProvider = ({ children }) => {
  const [themeMode, setThemeMode] = useState(() => {
    return localStorage.getItem('sw_theme_mode') || 'dark';
  });

  const [accentColor, setAccentColor] = useState(() => {
    return localStorage.getItem('sw_accent_color') || 'teal';
  });

  const [resolvedTheme, setResolvedTheme] = useState('dark');

  useEffect(() => {
    const root = document.documentElement;
    
    // Determine light or dark
    let activeTheme = themeMode;
    if (themeMode === 'system') {
      activeTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    setResolvedTheme(activeTheme);

    if (activeTheme === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.remove('dark');
      root.classList.add('light');
    }

    // Apply accent CSS variables
    const accentData = ACCENT_COLORS[accentColor] || ACCENT_COLORS.teal;
    Object.entries(accentData.vars).forEach(([key, val]) => {
      root.style.setProperty(key, val);
    });
    root.setAttribute('data-accent', accentColor);

    // Persist
    localStorage.setItem('sw_theme_mode', themeMode);
    localStorage.setItem('sw_accent_color', accentColor);

  }, [themeMode, accentColor]);

  // System listener when mode is system
  useEffect(() => {
    if (themeMode !== 'system') return;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => {
      const active = mediaQuery.matches ? 'dark' : 'light';
      setResolvedTheme(active);
      if (active === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    };
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [themeMode]);

  const toggleThemeMode = () => {
    setThemeMode((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <ThemeContext.Provider value={{
      themeMode,
      setThemeMode,
      accentColor,
      setAccentColor,
      resolvedTheme,
      toggleThemeMode,
      ACCENT_COLORS
    }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

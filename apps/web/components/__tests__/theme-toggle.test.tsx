import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

import { ThemeToggle } from '../theme-toggle';

const setTheme = vi.fn();
const useThemeMock = vi.fn();

vi.mock('next-themes', () => ({
  useTheme: () => useThemeMock(),
}));

describe('ThemeToggle', () => {
  beforeEach(() => {
    setTheme.mockReset();
    useThemeMock.mockReset();
  });

  it('switches to dark when resolvedTheme is light', () => {
    useThemeMock.mockReturnValue({ resolvedTheme: 'light', setTheme });
    render(<ThemeToggle />);
    fireEvent.click(screen.getByRole('button', { name: /toggle theme/i }));
    expect(setTheme).toHaveBeenCalledWith('dark');
  });

  it('switches to light when resolvedTheme is dark (system or explicit)', () => {
    // Reproduces the previous bug: with `defaultTheme="system"` and a dark
    // system preference, theme === 'system' but resolvedTheme === 'dark'.
    useThemeMock.mockReturnValue({ resolvedTheme: 'dark', setTheme });
    render(<ThemeToggle />);
    fireEvent.click(screen.getByRole('button', { name: /toggle theme/i }));
    expect(setTheme).toHaveBeenCalledWith('light');
  });
});

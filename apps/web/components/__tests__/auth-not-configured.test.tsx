import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';

import { AuthNotConfigured } from '../auth-not-configured';

describe('AuthNotConfigured', () => {
  it('explains how to enable Clerk and links back home', () => {
    render(<AuthNotConfigured />);
    expect(
      screen.getByRole('heading', { name: /auth not configured/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY/),
    ).toBeInTheDocument();
    const home = screen.getByRole('link', { name: /back to home/i });
    expect(home).toHaveAttribute('href', '/');
  });
});

import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';

import { LinkButton } from '../link-button';

describe('LinkButton', () => {
  it('renders with href and children', () => {
    render(<LinkButton href="/test">Click me</LinkButton>);
    const link = screen.getByRole('link', { name: /click me/i });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute('href', '/test');
  });

  it('merges custom className', () => {
    render(
      <LinkButton href="/test" className="custom-class">
        Link
      </LinkButton>,
    );
    expect(screen.getByRole('link')).toHaveClass('custom-class');
  });
});

import { render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { Form } from './form';
import { SubmitButton } from './submit-button';

function JoinForm() {
  return (
    <Form aria-label='Join'>
      <input name='password' defaultValue='secret' />
      <SubmitButton mainText='Join' submittingText='Joining' isSubmitting={false} />
    </Form>
  );
}

describe('Form before hydration', () => {
  it('serves a disabled submit button and a POST form, so an early submission cannot put fields in the URL', () => {
    const container = document.createElement('div');
    container.innerHTML = renderToString(<JoinForm />);

    expect(container.querySelector('form')?.getAttribute('method')).toBe('post');
    expect(container.querySelector('button[type="submit"]')?.hasAttribute('disabled')).toBe(true);
  });

  it('enables the submit button once React handles the page', () => {
    render(<JoinForm />);

    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Join' }).disabled).toBe(false);
  });
});

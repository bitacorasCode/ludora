import { AUTH_VALIDATION } from '@ludora/contracts/auth';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe, toHaveNoViolations } from 'jest-axe';
import { createTranslator, NextIntlClientProvider } from 'next-intl';
import { toast } from 'sonner';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { APP_ROUTES } from '@/config/routes';
import { EMAIL_VERIFICATION_DELIVERY, EMAIL_VERIFICATION_QUERY_PARAMS } from '@/features/email-verification/config';
import { ACTION_ERROR_CODES, OPERATION_STATUS } from '@/lib/actions';
import esMessages from '@/messages/es.json';

import { registerUser } from '../actions';
import { RegisterPageContent } from './register-page-content';

const push = vi.hoisted(() => vi.fn());

vi.mock('../actions', () => ({ registerUser: vi.fn() }));
vi.mock('@/i18n/navigation', () => ({
  Link: 'a',
  useRouter: () => ({ push }),
}));

expect.extend(toHaveNoViolations);

const validation = createTranslator({
  locale: 'es',
  messages: esMessages,
  namespace: 'Register.validation',
});

beforeEach(() => {
  vi.spyOn(toast, 'warning').mockReturnValue('register-warning');
  vi.spyOn(toast, 'error').mockReturnValue('register-error');
});

beforeAll(() => {
  if (!HTMLElement.prototype.scrollIntoView) {
    HTMLElement.prototype.scrollIntoView = () => {};
  }
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

function fillValidRegisterForm() {
  fireEvent.change(screen.getByLabelText('Nombre de usuario'), {
    target: { value: 'Juanito123' },
  });
  fireEvent.change(screen.getByLabelText('Correo electrónico'), {
    target: { value: 'juan@example.com' },
  });
  fireEvent.change(screen.getByLabelText('Contraseña'), {
    target: { value: 'contraseña123' },
  });
  fireEvent.change(screen.getByLabelText('Confirmar contraseña'), {
    target: { value: 'contraseña123' },
  });
}

describe('RegisterPageContent integration', () => {
  it('didnt have accessibility violations', async () => {
    const { container } = render(
      <NextIntlClientProvider locale='es' messages={esMessages}>
        <RegisterPageContent />
      </NextIntlClientProvider>,
    );

    const results = await axe(container);

    expect(results).toHaveNoViolations();
  });

  it('renders a skip link to the form', () => {
    render(
      <NextIntlClientProvider locale='es' messages={esMessages}>
        <RegisterPageContent />
      </NextIntlClientProvider>,
    );

    const skipLink = screen.getByRole('link', { name: 'Saltar al formulario' });

    expect(skipLink.getAttribute('href')).toBe('#register-form');
  });

  it('show specific errors when trying to save with invalid fields', async () => {
    render(
      <NextIntlClientProvider locale='es' messages={esMessages}>
        <RegisterPageContent />
      </NextIntlClientProvider>,
    );

    fireEvent.change(screen.getByPlaceholderText('Juanito123'), {
      target: { value: 'A' },
    });

    fireEvent.change(screen.getByPlaceholderText('juan.perez@ejemplo.com'), {
      target: { value: 'correo-inválido' },
    });

    fireEvent.change(screen.getByPlaceholderText('Crea una contraseña'), {
      target: { value: 'corta' },
    });

    fireEvent.click(screen.getByRole('button', { name: esMessages.Register.createAccountWithEmail }));

    await waitFor(() => {
      expect(
        screen.getByText(validation('nicknameMin', { minLength: AUTH_VALIDATION.nicknameMinLength })),
      ).toBeTruthy();
    });

    await waitFor(() => {
      expect(
        screen.getByText(esMessages.Register.validation.confirmPasswordRequired),
      ).toBeTruthy();
    });

    expect(registerUser).not.toHaveBeenCalled();
  });

  it('shows the mismatch error on the confirmation field', async () => {
    render(
      <NextIntlClientProvider locale='es' messages={esMessages}>
        <RegisterPageContent />
      </NextIntlClientProvider>,
    );

    fillValidRegisterForm();
    fireEvent.change(screen.getByLabelText('Confirmar contraseña'), {
      target: { value: 'otraContraseña123' },
    });
    fireEvent.click(screen.getByRole('button', { name: esMessages.Register.createAccountWithEmail }));

    expect(await screen.findByText(esMessages.Register.validation.passwordMismatch)).toBeTruthy();
    expect(screen.getByLabelText('Confirmar contraseña').getAttribute('aria-invalid')).toBe('true');
    expect(registerUser).not.toHaveBeenCalled();
  });

  it('shows a server validation error', async () => {
    vi.mocked(registerUser).mockResolvedValueOnce({
      status: OPERATION_STATUS.error,
      error: {
        errorCode: ACTION_ERROR_CODES.validationFailed,
        validationErrors: [esMessages.Register.validation.emailInvalid],
      },
    });

    render(
      <NextIntlClientProvider locale='es' messages={esMessages}>
        <RegisterPageContent />
      </NextIntlClientProvider>,
    );

    fillValidRegisterForm();
    fireEvent.click(screen.getByRole('button', { name: esMessages.Register.createAccountWithEmail }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledExactlyOnceWith(
      esMessages.Register.feedback.errorTitle,
      {
        description: esMessages.Register.validation.emailInvalid,
        duration: Infinity,
      },
    ));
    expect(registerUser).toHaveBeenCalledOnce();
  });

  it('warns when an interrupted registration leaves the outcome unknown', async () => {
    vi.mocked(registerUser).mockRejectedValueOnce(new Error('Network error'));

    render(
      <NextIntlClientProvider locale='es' messages={esMessages}>
        <RegisterPageContent />
      </NextIntlClientProvider>,
    );

    fillValidRegisterForm();
    fireEvent.click(screen.getByRole('button', { name: esMessages.Register.createAccountWithEmail }));

    await waitFor(() => expect(toast.warning).toHaveBeenCalledExactlyOnceWith(
      esMessages.Register.feedback.outcomeUnconfirmed.title,
      { description: esMessages.Register.feedback.outcomeUnconfirmed.message },
    ));
    expect(registerUser).toHaveBeenCalledOnce();
  });

  it.each([
    ['queued for delivery', { emailQueued: true, emailSent: false }, {}],
    ['sent', { emailSent: true }, {}],
    ['neither sent nor queued', { emailSent: false }, {
      [EMAIL_VERIFICATION_QUERY_PARAMS.delivery]: EMAIL_VERIFICATION_DELIVERY.unconfirmed,
    }],
  ])('opens email verification for an email %s', async (_case, delivery, extraQuery) => {
    const data = { verificationId: 'verification-id', resendAvailableAt: '2026-12-14T12:01:00.000Z', ...delivery };
    vi.mocked(registerUser).mockResolvedValueOnce({ status: OPERATION_STATUS.success, data });

    render(
      <NextIntlClientProvider locale='es' messages={esMessages}>
        <RegisterPageContent />
      </NextIntlClientProvider>,
    );

    fillValidRegisterForm();
    fireEvent.click(screen.getByRole('button', { name: esMessages.Register.createAccountWithEmail }));

    await waitFor(() => expect(push).toHaveBeenCalledExactlyOnceWith({
      pathname: APP_ROUTES.verifyEmail,
      query: { verificationId: data.verificationId, resendAvailableAt: data.resendAvailableAt, ...extraQuery },
    }));
  });

  it('lets the user toggle password visibility with the keyboard', async () => {
    const user = userEvent.setup();
    render(
      <NextIntlClientProvider locale='es' messages={esMessages}>
        <RegisterPageContent />
      </NextIntlClientProvider>,
    );

    const password = screen.getByLabelText('Contraseña');
    const toggle = screen.getByRole('button', { name: 'Mostrar: Contraseña' });

    password.focus();
    await user.tab();
    expect(document.activeElement).toBe(toggle);
    expect(password.getAttribute('type')).toBe('password');

    await user.keyboard('{Enter}');
    expect(password.getAttribute('type')).toBe('text');
    expect(screen.getByRole('button', { name: 'Ocultar: Contraseña' }).getAttribute('aria-pressed')).toBe('true');

    await user.keyboard('{Enter}');
    expect(password.getAttribute('type')).toBe('password');
  });
});

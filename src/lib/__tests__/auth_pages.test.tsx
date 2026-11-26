import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from '../../context/ThemeContext';
import { SystemProvider } from '../../context/SystemContext';
import { ToastProvider } from '../../components/ui/Feedback';
import { AuthCallbackPage, LoginPage, RegisterPage } from '../../pages/auth/AuthPages';

const mockSignInWithPassword = vi.fn();
const mockSignUp = vi.fn();
const mockSignInWithOAuth = vi.fn();
const mockInitialize = vi.fn();
const mockGetSession = vi.fn();
const mockVerifyOtp = vi.fn();
const mockExchangeCodeForSession = vi.fn();

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({
    status: 'unauthenticated',
    user: null,
    role: 'user',
    isPasswordRecovery: false,
    clearPasswordRecoveryFlag: vi.fn(),
    workspace: {
      userPreferences: { currency: 'INR', theme: 'light', userName: 'Member', onboardingCompleted: false },
      expenses: [],
      income: [],
      monthlyBudgets: {},
      categoryBudgets: {},
      customCategories: [],
      customIncomeSources: [],
      categoryMetadata: {},
      accounts: [],
      budgets: [],
      goals: [],
      recurringRules: [],
      notifications: []
    }
  })
}));

vi.mock('../../lib/supabaseClient', () => ({
  setRememberDevice: vi.fn(),
  getSupabaseClient: async () => ({
    auth: {
      signInWithPassword: mockSignInWithPassword,
      signUp: mockSignUp,
      signInWithOAuth: mockSignInWithOAuth,
      initialize: mockInitialize,
      getSession: mockGetSession,
      verifyOtp: mockVerifyOtp,
      exchangeCodeForSession: mockExchangeCodeForSession
    }
  })
}));

function renderRoute(path: string, element: React.ReactNode) {
  return render(
    <ThemeProvider>
      <ToastProvider>
        <SystemProvider>
          <MemoryRouter initialEntries={[path]}>
            <Routes>
              <Route path="*" element={element} />
            </Routes>
          </MemoryRouter>
        </SystemProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

describe('Real Supabase Email & Google Auth Flows', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockInitialize.mockResolvedValue({ error: null });
    mockGetSession.mockResolvedValue({ data: { session: null }, error: null });
    mockVerifyOtp.mockResolvedValue({ error: null });
  });

  it('supports Supabase email sign-in, unverified resend prompt, and Google OAuth', async () => {
    mockSignInWithPassword.mockResolvedValueOnce({ error: new Error('Email not confirmed') });
    mockSignInWithOAuth.mockResolvedValueOnce({ error: null });

    renderRoute('/login', <LoginPage />);

    fireEvent.change(screen.getByLabelText(/Email address/i), { target: { value: 'lofi44764@gmail.com' } });
    fireEvent.change(screen.getByPlaceholderText(/Your password/i), { target: { value: 'StrongPass!23' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => {
      expect(mockSignInWithPassword).toHaveBeenCalledWith({
        email: 'lofi44764@gmail.com',
        password: 'StrongPass!23'
      });
      expect(screen.getByText(/Resend confirmation email/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Continue with Google/i }));
    await waitFor(() => {
      expect(mockSignInWithOAuth).toHaveBeenCalledWith({
        provider: 'google',
        options: {
          redirectTo: expect.stringMatching(/\/auth\/callback$/),
          queryParams: { prompt: 'select_account' }
        }
      });
    });
  });

  it('supports Google OAuth and email confirmation signup on RegisterPage', async () => {
    mockSignUp.mockResolvedValueOnce({
      data: { user: { id: 'u1', identities: [] }, session: null },
      error: null
    });

    renderRoute('/register', <RegisterPage />);

    expect(screen.getByRole('button', { name: /Continue with Google/i })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Full name/i), { target: { value: 'Piyush Kumar' } });
    fireEvent.change(screen.getByLabelText(/Email address/i), { target: { value: 'lofi44764@gmail.com' } });
    fireEvent.change(screen.getByLabelText(/^Password/i), { target: { value: 'StrongPass!23' } });
    fireEvent.change(screen.getByLabelText(/Confirm password/i), { target: { value: 'StrongPass!23' } });

    const checkboxes = screen.getAllByRole('checkbox');
    fireEvent.click(checkboxes[0]);
    fireEvent.click(checkboxes[1]);
    fireEvent.click(screen.getByRole('button', { name: /Create account/i }));

    await waitFor(() => {
      expect(screen.getByText(/already registered/i)).toBeInTheDocument();
    });
  });

  it('handles PKCE callback via initialize() without double-exchanging auth code', async () => {
    mockGetSession.mockResolvedValueOnce({ data: { session: { user: { id: 'u1' } } }, error: null });

    renderRoute('/auth/callback?code=abc123', <AuthCallbackPage />);

    await waitFor(() => {
      expect(mockInitialize).toHaveBeenCalledTimes(1);
      expect(mockExchangeCodeForSession).not.toHaveBeenCalled();
    });
  });

  it('displays helpful cross-device sign-in guidance when PKCE verifier is missing on email click', async () => {
    mockInitialize.mockResolvedValueOnce({
      error: { message: 'PKCE code verifier not found in storage.' }
    });

    renderRoute('/auth/callback?code=mailcode', <AuthCallbackPage />);

    await waitFor(() => {
      expect(screen.getByText(/Email link verified/i)).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /Sign In with Email or Google/i })).toBeInTheDocument();
    });
  });
});

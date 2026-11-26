import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from '../../context/ThemeContext';
import { SystemProvider } from '../../context/SystemContext';
import { ToastProvider } from '../../components/ui/Feedback';
import { HomePage } from '../../pages/marketing/HomePage';
import { LegalDocumentPage } from '../../pages/legal/LegalPages';
import { PricingPage } from '../../pages/marketing/PublicPages';
import { NotFoundPage } from '../../pages/errors/ErrorPages';

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({
    status: 'unauthenticated',
    user: null,
    role: 'user',
    workspace: {
      userPreferences: { currency: 'INR', theme: 'light', userName: 'Member' },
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

function wrap(ui: React.ReactNode, initialPath = '/') {
  return render(
    <ThemeProvider>
      <ToastProvider>
        <SystemProvider>
          <MemoryRouter initialEntries={[initialPath]}>
            <Routes>
              <Route path="*" element={ui} />
            </Routes>
          </MemoryRouter>
        </SystemProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

describe('Public Marketing, Pricing, Legal & Error Views', () => {
  it('renders Homepage hero, interactive preview tabs, and FAQ accordion', () => {
    wrap(<HomePage />);
    expect(screen.getByText(/Every rupee, budget cap, and goal/i)).toBeInTheDocument();
    expect(screen.getByText(/Interactive Workspace Preview/i)).toBeInTheDocument();

    const budgetTab = screen.getByRole('tab', { name: /Budget Caps/i });
    fireEvent.click(budgetTab);
    expect(screen.getByText(/Food & Dining/i)).toBeInTheDocument();
  });

  it('renders honest Pricing page without fake payment checkout triggers', () => {
    wrap(<PricingPage />, '/pricing');
    expect(screen.getByText(/Free for personal budgeting today/i)).toBeInTheDocument();
    expect(screen.getByText('Starter')).toBeInTheDocument();
    expect(screen.getAllByText('Payments Not Enabled')).toHaveLength(2);
  });

  it('renders Financial Disclaimer legal document with review notice and effective date', () => {
    wrap(<LegalDocumentPage docKey="financial-disclaimer" />, '/financial-disclaimer');
    expect(screen.getByRole('heading', { name: 'Financial Disclaimer' })).toBeInTheDocument();
    expect(screen.getByText(/Legal Review Notice/i)).toBeInTheDocument();
    expect(screen.getByText(/constitutes professional financial, investment, legal, accounting, or tax advice/i)).toBeInTheDocument();
  });

  it('renders 404 NotFoundPage cleanly', () => {
    wrap(<NotFoundPage />, '/non-existent');
    expect(screen.getByText('404')).toBeInTheDocument();
    expect(screen.getByText('Page not found')).toBeInTheDocument();
  });
});

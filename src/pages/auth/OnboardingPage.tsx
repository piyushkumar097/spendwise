import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Moon, Sun } from 'lucide-react';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { Button } from '../../components/ui/Button';
import { Card, ProgressBar } from '../../components/ui/DataDisplay';
import { CurrencyInput, Input, Select } from '../../components/ui/FormControls';
import { useAuth } from '../../context/AuthContext';
import { useDocumentMeta } from '../../hooks/useDocumentMeta';
import { COUNTRIES, CURRENCIES } from '../../lib/constants';
import { getCurrentMonthString } from '../../lib/calculations';
import type { BudgetPeriodType, CurrencyCode, UserSegment } from '../../types/finance';

const GOAL_FOCUS_OPTIONS = [
  'Track daily micro-expenses',
  'Stay within monthly budget',
  'Build an emergency fund',
  'Save for laptop / tech / travel',
  'Manage student allowance'
];

export function OnboardingPage() {
  useDocumentMeta({
    title: 'Setup Your Workspace — SpendWise',
    description: 'Configure currency, profile, budget period, and preferences.',
    noindex: true
  });

  const { user, workspace, updateWorkspace } = useAuth();
  const navigate = useNavigate();
  const prefs = workspace.userPreferences;

  const [step, setStep] = useState(1);
  const [fullName, setFullName] = useState(
    prefs.userName || user?.user_metadata?.full_name || user?.email?.split('@')[0] || ''
  );
  const [country, setCountry] = useState(prefs.country || 'IN');
  const [currency, setCurrency] = useState<CurrencyCode>(prefs.currency || 'INR');
  const [segment, setSegment] = useState<UserSegment>(prefs.userSegment || 'student');
  const [budgetPeriod, setBudgetPeriod] = useState<BudgetPeriodType>(prefs.preferredBudgetPeriod || 'monthly');
  const [incomeRange, setIncomeRange] = useState(prefs.monthlyIncomeRange || '');
  const [initialBudget, setInitialBudget] = useState('');
  const [goalsFocus, setGoalsFocus] = useState<string[]>(prefs.financialGoalsFocus || []);
  const [theme, setTheme] = useState<'light' | 'dark'>(prefs.theme || 'light');
  const [budgetAlerts, setBudgetAlerts] = useState(prefs.notifications.budgetWarnings);
  const [recurringAlerts, setRecurringAlerts] = useState(prefs.notifications.recurringReminders);

  const toggleFocus = (item: string) => {
    setGoalsFocus((prev) => (prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]));
  };

  const handleCountryChange = (nextCountry: string) => {
    setCountry(nextCountry);
    const match = COUNTRIES.find((c) => c.code === nextCountry);
    if (match) setCurrency(match.defaultCurrency);
  };

  const finishOnboarding = (skippedOptional = false) => {
    const month = getCurrentMonthString();
    const parsedBudget = Number(initialBudget);

    updateWorkspace((prev) => {
      const nextBudgets = { ...prev.monthlyBudgets };
      if (!skippedOptional && Number.isFinite(parsedBudget) && parsedBudget > 0) {
        nextBudgets[month] = Number(parsedBudget.toFixed(2));
      }

      return {
        ...prev,
        monthlyBudgets: nextBudgets,
        userPreferences: {
          ...prev.userPreferences,
          userName: fullName.trim() || prev.userPreferences.userName || 'Member',
          country,
          currency,
          userSegment: segment,
          studentMode: segment === 'student',
          preferredBudgetPeriod: budgetPeriod,
          monthlyIncomeRange: skippedOptional ? '' : incomeRange,
          financialGoalsFocus: skippedOptional ? [] : goalsFocus,
          theme,
          onboardingCompleted: true,
          onboardingStep: 3,
          notifications: {
            ...prev.userPreferences.notifications,
            budgetWarnings: budgetAlerts,
            recurringReminders: recurringAlerts
          }
        }
      };
    }, 'Workspace configured — starting cleanly at zero!');

    navigate('/app/dashboard', { replace: true });
  };

  return (
    <div style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', padding: '1.5rem 1rem', background: 'var(--bg-canvas)' }}>
      <div style={{ width: 'min(100%, 580px)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
          <BrandLogo size={34} />
          <span className="t-caption t-money">Step {step} of 3</span>
        </div>

        <Card elevated padding="clamp(1.25rem, 4vw, 2rem)">
          <div style={{ marginBottom: '1.5rem' }}>
            <ProgressBar value={step} max={3} status="brand" label={`Onboarding step ${step} of 3`} height={6} />
          </div>

          {step === 1 && (
            <div style={{ display: 'grid', gap: '1rem' }}>
              <div>
                <h1 className="t-page">Welcome to SpendWise</h1>
                <p className="t-secondary" style={{ marginTop: '0.3rem' }}>
                  Let’s personalize your currency, profile mode, and regional formatting. Your ledger starts clean with zero fake data.
                </p>
              </div>

              <Input label="Display name" required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="How should we greet you?" />

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))', gap: '1rem' }}>
                <Select
                  label="Country / Region"
                  value={country}
                  onChange={(e) => handleCountryChange(e.target.value)}
                  options={COUNTRIES.map((c) => ({ value: c.code, label: c.label }))}
                />
                <Select
                  label="Preferred currency"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                  options={Object.values(CURRENCIES).map((c) => ({ value: c.code, label: c.label }))}
                />
              </div>

              <Select
                label="Profile mode"
                hint="Student mode highlights Pocket Money and academic expense categories."
                value={segment}
                onChange={(e) => setSegment(e.target.value as UserSegment)}
                options={[
                  { value: 'student', label: 'Student (Enables Pocket Money & Student Mode)' },
                  { value: 'professional', label: 'Working Professional' },
                  { value: 'freelancer', label: 'Freelancer / Independent' },
                  { value: 'household', label: 'Personal & Household' }
                ]}
              />

              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem', marginTop: '0.5rem' }}>
                <Button variant="ghost" onClick={() => finishOnboarding(true)}>
                  Skip remaining steps
                </Button>
                <Button onClick={() => setStep(2)} rightIcon={<ArrowRight size={16} />} disabled={!fullName.trim()}>
                  Continue
                </Button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div style={{ display: 'grid', gap: '1rem' }}>
              <div>
                <h1 className="t-page">Budget rhythm &amp; optional target</h1>
                <p className="t-secondary" style={{ marginTop: '0.3rem' }}>
                  Choose your default planning window. You can change or skip any optional field anytime.
                </p>
              </div>

              <Select
                label="Preferred budget period"
                value={budgetPeriod}
                onChange={(e) => setBudgetPeriod(e.target.value as BudgetPeriodType)}
                options={[
                  { value: 'monthly', label: 'Monthly (Recommended)' },
                  { value: 'weekly', label: 'Weekly' },
                  { value: 'annual', label: 'Annual' }
                ]}
              />

              <Select
                label="Monthly income range (optional)"
                value={incomeRange}
                onChange={(e) => setIncomeRange(e.target.value)}
                options={[
                  { value: '', label: 'Prefer not to specify' },
                  { value: 'under_10k', label: 'Allowance / Part-time (< 10,000)' },
                  { value: '10k_50k', label: '10,000 – 50,000' },
                  { value: '50k_150k', label: '50,000 – 1,50,000' },
                  { value: '150k_plus', label: '1,50,000+' }
                ]}
              />

              <CurrencyInput
                label={`Set an initial budget for ${getCurrentMonthString()} (optional)`}
                currency={currency}
                value={initialBudget}
                onChange={(e) => setInitialBudget(e.target.value)}
                placeholder="e.g. 8000"
                hint="Leave blank to start at ₹0 / unallocated."
              />

              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem', marginTop: '0.5rem' }}>
                <Button variant="outline" leftIcon={<ArrowLeft size={16} />} onClick={() => setStep(1)}>
                  Back
                </Button>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <Button variant="ghost" onClick={() => setStep(3)}>
                    Skip
                  </Button>
                  <Button onClick={() => setStep(3)} rightIcon={<ArrowRight size={16} />}>
                    Continue
                  </Button>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div style={{ display: 'grid', gap: '1.1rem' }}>
              <div>
                <h1 className="t-page">Goals, theme &amp; alerts</h1>
                <p className="t-secondary" style={{ marginTop: '0.3rem' }}>
                  Select your focus areas and display preferences.
                </p>
              </div>

              <div>
                <span className="sw-label" style={{ marginBottom: '0.5rem', display: 'block' }}>Financial goals focus (optional)</span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                  {GOAL_FOCUS_OPTIONS.map((item) => {
                    const active = goalsFocus.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleFocus(item)}
                        className={`sw-btn sw-btn-sm ${active ? 'sw-btn-primary' : 'sw-btn-outline'}`}
                      >
                        {active && <Check size={14} aria-hidden="true" />}
                        <span>{item}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="sw-label" style={{ marginBottom: '0.5rem', display: 'block' }}>Theme preference</span>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
                  <Button variant={theme === 'light' ? 'primary' : 'outline'} leftIcon={<Sun size={16} />} onClick={() => setTheme('light')}>
                    Light Theme
                  </Button>
                  <Button variant={theme === 'dark' ? 'primary' : 'outline'} leftIcon={<Moon size={16} />} onClick={() => setTheme('dark')}>
                    Dark Theme
                  </Button>
                </div>
              </div>

              <div style={{ display: 'grid', gap: '0.5rem' }}>
                <span className="sw-label">Notification preferences</span>
                <label style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', fontSize: '0.86rem' }}>
                  <input type="checkbox" checked={budgetAlerts} onChange={(e) => setBudgetAlerts(e.target.checked)} style={{ accentColor: 'var(--brand-primary)' }} />
                  <span>Alert me when spending reaches 80% or 100% of my budget</span>
                </label>
                <label style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', fontSize: '0.86rem' }}>
                  <input type="checkbox" checked={recurringAlerts} onChange={(e) => setRecurringAlerts(e.target.checked)} style={{ accentColor: 'var(--brand-primary)' }} />
                  <span>Notify when recurring schedules post</span>
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem', marginTop: '0.5rem' }}>
                <Button variant="outline" leftIcon={<ArrowLeft size={16} />} onClick={() => setStep(2)}>
                  Back
                </Button>
                <Button onClick={() => finishOnboarding(false)} leftIcon={<Check size={16} />}>
                  Launch SpendWise
                </Button>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { RequireAdminRole, RequireAuth } from './components/auth/RouteGuards';
import { ToastProvider } from './components/ui/Feedback';
import { AuthProvider } from './context/AuthContext';
import { SystemProvider } from './context/SystemContext';
import { ThemeProvider } from './context/ThemeContext';
import { PublicLayout } from './layouts/PublicLayout';
import { HomePage } from './pages/marketing/HomePage';
import { AboutPage, ContactPage, FaqPage, FeaturesPage, PricingPage, SecurityPage as PublicSecurityPage } from './pages/marketing/PublicPages';
import { LegalDocumentPage } from './pages/legal/LegalPages';
import { AuthCallbackPage, ForgotPasswordPage, LoginPage, RegisterPage, ResetPasswordPage, VerifyEmailPage } from './pages/auth/AuthPages';
import { OnboardingPage } from './pages/auth/OnboardingPage';
import { ForbiddenPage, MaintenancePage, NotFoundPage, ServerErrorPage } from './pages/errors/ErrorPages';

// Route-split private application and admin bundles so public visitors load minimal JS
const AppLayout = lazy(() => import('./layouts/AppLayout').then((m) => ({ default: m.AppLayout })));
const DashboardPage = lazy(() => import('./pages/app/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const TransactionsPage = lazy(() => import('./pages/app/TransactionsPage').then((m) => ({ default: m.TransactionsPage })));
const ExpensesPage = lazy(() => import('./pages/app/ExpensesIncomePages').then((m) => ({ default: m.ExpensesPage })));
const IncomePage = lazy(() => import('./pages/app/ExpensesIncomePages').then((m) => ({ default: m.IncomePage })));
const BudgetsPage = lazy(() => import('./pages/app/BudgetsCategoriesPages').then((m) => ({ default: m.BudgetsPage })));
const CategoriesPage = lazy(() => import('./pages/app/BudgetsCategoriesPages').then((m) => ({ default: m.CategoriesPage })));
const AnalyticsPage = lazy(() => import('./pages/app/AnalyticsReportsPages').then((m) => ({ default: m.AnalyticsPage })));
const ReportsPage = lazy(() => import('./pages/app/AnalyticsReportsPages').then((m) => ({ default: m.ReportsPage })));
const GoalsPage = lazy(() => import('./pages/app/PlanningPages').then((m) => ({ default: m.GoalsPage })));
const RecurringPage = lazy(() => import('./pages/app/PlanningPages').then((m) => ({ default: m.RecurringPage })));
const AccountsPage = lazy(() => import('./pages/app/PlanningPages').then((m) => ({ default: m.AccountsPage })));
const NotificationsPage = lazy(() => import('./pages/app/AccountPages').then((m) => ({ default: m.NotificationsPage })));
const SettingsPage = lazy(() => import('./pages/app/AccountPages').then((m) => ({ default: m.SettingsPage })));
const ProfilePage = lazy(() => import('./pages/app/AccountPages').then((m) => ({ default: m.ProfilePage })));
const AccountSecurityPage = lazy(() => import('./pages/app/AccountPages').then((m) => ({ default: m.SecurityPage })));
const HelpPage = lazy(() => import('./pages/app/AccountPages').then((m) => ({ default: m.HelpPage })));

const AdminLayout = lazy(() => import('./layouts/AdminLayout').then((m) => ({ default: m.AdminLayout })));
const AdminOverviewPage = lazy(() => import('./pages/admin/AdminPages').then((m) => ({ default: m.AdminOverviewPage })));
const AdminUsersPage = lazy(() => import('./pages/admin/AdminPages').then((m) => ({ default: m.AdminUsersPage })));
const AdminUserDetailPage = lazy(() => import('./pages/admin/AdminPages').then((m) => ({ default: m.AdminUserDetailPage })));
const AdminRolesPage = lazy(() => import('./pages/admin/AdminPages').then((m) => ({ default: m.AdminRolesPage })));
const AdminSettingsPage = lazy(() => import('./pages/admin/AdminPages').then((m) => ({ default: m.AdminSettingsPage })));
const AdminMonitoringPage = lazy(() => import('./pages/admin/AdminPages').then((m) => ({ default: m.AdminMonitoringPage })));
const AdminAuditLogsPage = lazy(() => import('./pages/admin/AdminPages').then((m) => ({ default: m.AdminAuditLogsPage })));

function RouteFallback() {
  return (
    <div style={{ minHeight: '60dvh', display: 'grid', placeItems: 'center', color: 'var(--text-muted)' }}>
      Loading view…
    </div>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <ThemeProvider>
          <ToastProvider>
            <SystemProvider>
              <AuthProvider>
                <BrowserRouter>
                  <Suspense fallback={<RouteFallback />}>
                    <Routes>
                      {/* Public Marketing & Legal Website */}
                      <Route element={<PublicLayout />}>
                        <Route path="/" element={<HomePage />} />
                        <Route path="/about" element={<AboutPage />} />
                        <Route path="/features" element={<FeaturesPage />} />
                        <Route path="/pricing" element={<PricingPage />} />
                        <Route path="/contact" element={<ContactPage />} />
                        <Route path="/faq" element={<FaqPage />} />
                        <Route path="/security" element={<PublicSecurityPage />} />

                        <Route path="/privacy-policy" element={<LegalDocumentPage docKey="privacy-policy" />} />
                        <Route path="/terms-of-service" element={<LegalDocumentPage docKey="terms-of-service" />} />
                        <Route path="/cookie-policy" element={<LegalDocumentPage docKey="cookie-policy" />} />
                        <Route path="/disclaimer" element={<LegalDocumentPage docKey="disclaimer" />} />
                        <Route path="/financial-disclaimer" element={<LegalDocumentPage docKey="financial-disclaimer" />} />
                        <Route path="/data-deletion" element={<LegalDocumentPage docKey="data-deletion" />} />
                        <Route path="/refund-policy" element={<LegalDocumentPage docKey="refund-policy" />} />
                        <Route path="/acceptable-use-policy" element={<LegalDocumentPage docKey="acceptable-use-policy" />} />
                      </Route>

                      {/* Authentication & Onboarding */}
                      <Route path="/login" element={<LoginPage />} />
                      <Route path="/register" element={<RegisterPage />} />
                      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                      <Route path="/reset-password" element={<ResetPasswordPage />} />
                      <Route path="/verify-email" element={<VerifyEmailPage />} />
                      <Route path="/auth/callback" element={<AuthCallbackPage />} />

                      <Route element={<RequireAuth />}>
                        <Route path="/onboarding" element={<OnboardingPage />} />

                        {/* Main User Application */}
                        <Route path="/app" element={<AppLayout />}>
                          <Route index element={<Navigate to="/app/dashboard" replace />} />
                          <Route path="dashboard" element={<DashboardPage />} />
                          <Route path="transactions" element={<TransactionsPage />} />
                          <Route path="expenses" element={<ExpensesPage />} />
                          <Route path="income" element={<IncomePage />} />
                          <Route path="budgets" element={<BudgetsPage />} />
                          <Route path="categories" element={<CategoriesPage />} />
                          <Route path="analytics" element={<AnalyticsPage />} />
                          <Route path="goals" element={<GoalsPage />} />
                          <Route path="recurring" element={<RecurringPage />} />
                          <Route path="accounts" element={<AccountsPage />} />
                          <Route path="reports" element={<ReportsPage />} />
                          <Route path="notifications" element={<NotificationsPage />} />
                          <Route path="settings" element={<SettingsPage />} />
                          <Route path="profile" element={<ProfilePage />} />
                          <Route path="security" element={<AccountSecurityPage />} />
                          <Route path="help" element={<HelpPage />} />
                        </Route>
                      </Route>

                      {/* Isolated Protected Admin Control Center */}
                      <Route element={<RequireAdminRole />}>
                        <Route path="/admin" element={<AdminLayout />}>
                          <Route index element={<AdminOverviewPage />} />
                          <Route path="users" element={<AdminUsersPage />} />
                          <Route path="users/:id" element={<AdminUserDetailPage />} />
                          <Route path="roles" element={<AdminRolesPage />} />
                          <Route path="settings" element={<AdminSettingsPage />} />
                          <Route path="monitoring" element={<AdminMonitoringPage />} />
                          <Route path="audit-logs" element={<AdminAuditLogsPage />} />
                        </Route>
                      </Route>

                      {/* Error & Status Routes */}
                      <Route path="/403" element={<ForbiddenPage />} />
                      <Route path="/500" element={<ServerErrorPage />} />
                      <Route path="/maintenance" element={<MaintenancePage />} />
                      <Route path="*" element={<NotFoundPage />} />
                    </Routes>
                  </Suspense>
                </BrowserRouter>
              </AuthProvider>
            </SystemProvider>
          </ToastProvider>
        </ThemeProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}

export default App;

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout';
import { HomePage } from '../pages/public/HomePage';
import { DistrictNewsPage } from '../pages/public/DistrictNewsPage';
import { GeneralNewsPage } from '../pages/public/GeneralNewsPage';
import { TrendingPage } from '../pages/public/TrendingPage';
import { LiveNewsPage } from '../pages/public/LiveNewsPage';
import { ArticleDetailPage } from '../pages/public/ArticleDetailPage';
import { SearchResultsPage } from '../pages/public/SearchResultsPage';
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { SavedArticlesPage } from '../pages/reader/SavedArticlesPage';
import { NotificationsPage } from '../pages/reader/NotificationsPage';
import { ProfileSettingsPage } from '../pages/reader/ProfileSettingsPage';
import { SubmitArticlePage } from '../pages/author/SubmitArticlePage';
import { MySubmissionsPage } from '../pages/author/MySubmissionsPage';
import { DistrictAdminDashboard } from '../pages/admin/DistrictAdminDashboard';
import { SuperAdminDashboard } from '../pages/superadmin/SuperAdminDashboard';

export function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Dedicated Auth routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Main News & Workspace Shell */}
        <Route
          path="*"
          element={
            <AppLayout>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/trending" element={<TrendingPage />} />
                <Route path="/district/:slug" element={<DistrictNewsPage />} />
                <Route path="/general" element={<GeneralNewsPage />} />
                <Route path="/breaking" element={<LiveNewsPage />} />
                <Route path="/live" element={<Navigate to="/breaking" replace />} />
                <Route path="/article/:id" element={<ArticleDetailPage />} />
                <Route path="/search" element={<SearchResultsPage />} />

                {/* Reader pages */}
                <Route path="/saved" element={<SavedArticlesPage />} />
                <Route path="/subscriptions" element={<Navigate to="/profile#district-notifications" replace />} />
                <Route path="/notifications" element={<NotificationsPage />} />
                <Route path="/profile" element={<ProfileSettingsPage />} />

                {/* Volunteer Author pages */}
                <Route path="/author/submit" element={<SubmitArticlePage />} />
                <Route path="/author/submissions" element={<MySubmissionsPage />} />

                {/* Role-based Admin Dashboards */}
                <Route path="/admin" element={<DistrictAdminDashboard />} />
                <Route path="/superadmin" element={<SuperAdminDashboard />} />

                {/* Fallback */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </AppLayout>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

import { useEffect, useRef } from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigationType,
} from 'react-router-dom';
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

const scrollPositionsByKey = new Map<string, number>();

function ScrollPositionManager() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const activeKeyRef = useRef(location.key);
  const restoringRef = useRef(false);

  useEffect(() => {
    const onScroll = () => {
      if (restoringRef.current) return;
      scrollPositionsByKey.set(activeKeyRef.current, window.scrollY);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const targetKey = location.key;
    const savedY = scrollPositionsByKey.get(targetKey);
    activeKeyRef.current = targetKey;

    if (navigationType === 'POP' && typeof savedY === 'number') {
      restoringRef.current = true;
      const raf1 = window.requestAnimationFrame(() => {
        window.scrollTo({ top: savedY, behavior: 'instant' as ScrollBehavior });
        window.requestAnimationFrame(() => {
          window.scrollTo({ top: savedY, behavior: 'instant' as ScrollBehavior });
          restoringRef.current = false;
        });
      });
      return () => {
        restoringRef.current = false;
        window.cancelAnimationFrame(raf1);
      };
    }
  }, [location.key, navigationType]);

  return null;
}

export function AppRoutes() {
  return (
    <BrowserRouter>
      <ScrollPositionManager />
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

import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import AppLayout from './layouts/AppLayout';
import { useTheme } from './hooks/useTheme';
import HomePage from './pages/HomePage';
import SearchPage from './pages/SearchPage';
import BookDetailPage from './pages/BookDetailPage';
import ReaderPage from './pages/ReaderPage';
import SettingsPage from './pages/SettingsPage';
import ExplorePage from './pages/ExplorePage';
import CategoriesPage from './pages/CategoriesPage';
import LibraryPage from './pages/LibraryPage';
import DownloadsPage from './pages/DownloadsPage';
import AboutPage from './pages/AboutPage';
import PlaceholderPage from './pages/PlaceholderPage';

function AppRoutes() {
  const location = useLocation();
  if (location.pathname.startsWith('/read/')) {
    return (
      <Routes>
        <Route path="/read/:id" element={<ReaderPage />} />
      </Routes>
    );
  }
  return (
    <AppLayout>
      <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/explore" element={<ExplorePage />} />
      <Route path="/search" element={<SearchPage />} />
      <Route path="/categories" element={<CategoriesPage />} />
      <Route path="/book/:id" element={<BookDetailPage />} />
      <Route path="/library" element={<LibraryPage />} />
      <Route path="/downloads" element={<DownloadsPage />} />
      <Route path="/settings" element={<SettingsPage />} />
      <Route path="/about" element={<AboutPage />} />
      <Route
        path="*"
        element={<PlaceholderPage title="Page not found" description="That page does not exist." />}
      />
      </Routes>
    </AppLayout>
  );
}

export default function App() {
  useTheme();

  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}

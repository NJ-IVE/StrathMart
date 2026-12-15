import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import AppShell from './components/AppShell';

import LandingPage from './pages/LandingPage';
import BuyerRegisterPage from './pages/BuyerRegisterPage';
import SellerRegisterPage from './pages/SellerRegisterPage';
import ListingFeedPage from './pages/ListingFeedPage';
import ListingDetailPage from './pages/ListingDetailPage';
import CreateListingPage from './pages/CreateListingPage';
import MyListingsPage from './pages/MyListingsPage';
import ChatPage from './pages/ChatPage';
import TransactionConfirmPage from './pages/TransactionConfirmPage';
import UserProfilePage from './pages/UserProfilePage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import AnalyticsPage from './pages/AnalyticsPage';
import AccountSettingsPage from './pages/AccountSettingsPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import ConversationsPage from './pages/ConversationsPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppShell>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/register/buyer" element={<BuyerRegisterPage />} />
          <Route path="/register/seller" element={<SellerRegisterPage />} />
          <Route path="/listings" element={<ListingFeedPage />} />
          <Route path="/listings/create" element={
            <ProtectedRoute roles={['seller']}>
              <CreateListingPage />
            </ProtectedRoute>
          } />
          <Route path="/listings/my" element={
            <ProtectedRoute roles={['seller']}>
              <MyListingsPage />
            </ProtectedRoute>
          } />
          <Route path="/listings/:listingId" element={<ListingDetailPage />} />
          <Route path="/listings/:listingId/edit" element={
            <ProtectedRoute roles={['seller']}>
              <CreateListingPage />
            </ProtectedRoute>
          } />
          <Route path="/chat/:listingId" element={
            <ProtectedRoute>
              <ChatPage />
            </ProtectedRoute>
          } />
          <Route path="/transaction/:transactionId" element={
            <ProtectedRoute>
              <TransactionConfirmPage />
            </ProtectedRoute>
          } />
          <Route path="/profile/:userId" element={<UserProfilePage />} />
          <Route path="/admin" element={
            <ProtectedRoute roles={['admin']}>
              <AdminDashboardPage />
            </ProtectedRoute>
          } />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/account" element={
            <ProtectedRoute>
              <AccountSettingsPage />
            </ProtectedRoute>
          } />
          <Route path="/conversations" element={
            <ProtectedRoute roles={['seller']}>
              <ConversationsPage />
            </ProtectedRoute>
          } />
          <Route path="/admin/analytics" element={
            <ProtectedRoute roles={['admin']}>
              <AnalyticsPage />
            </ProtectedRoute>
          } />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </AppShell>
      </AuthProvider>
    </BrowserRouter>
  );
}

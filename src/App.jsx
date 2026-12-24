import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, useLocation, Outlet } from 'react-router-dom'
import { ToastProvider } from './context/ToastContext'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import ScrollToTop from './components/ScrollToTop'
import HomePage from './pages/HomePage'
import TemplatesPage from './pages/TemplatesPage'
import CreateBiodataPage from './pages/CreateBiodataPage'
import PreviewPage from './pages/PreviewPage'
import PaymentPage from './pages/PaymentPage'
import SuccessPage from './pages/SuccessPage'
import ContactPage from './pages/ContactPage'
import ReferralPage from './pages/ReferralPage'
import PayoutRequestPage from './pages/PayoutRequestPage'
import TermsPage from './pages/TermsPage'
import RefundPolicyPage from './pages/RefundPolicyPage'
import PrivacyPage from './pages/PrivacyPage'
import BlogListPage from './pages/BlogListPage'
import BlogPostPage from './pages/BlogPostPage'
import AdminApp from './admin/AdminApp'
import TawkTo from './components/TawkTo'

import usePublicSettings from './hooks/usePublicSettings'

function DynamicSiteSettings() {
  const location = useLocation()
  const { siteTitle } = usePublicSettings()

  useEffect(() => {
    try {
      const params = new URLSearchParams(location.search)
      const ref = params.get('ref')
      const coupon = params.get('coupon')
      if (ref) {
        localStorage.setItem('jodimaker_referral_code', ref.trim().toUpperCase())
        sessionStorage.setItem('jodimaker_referral_code', ref.trim().toUpperCase())
      }
      if (coupon) {
        localStorage.setItem('jodimaker_coupon_code', coupon.trim().toUpperCase())
      }
    } catch { /* ignore storage errors */ }
  }, [location.search])

  return null
}

function PublicLayout() {
  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}

function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <ScrollToTop />
        <DynamicSiteSettings />
        <TawkTo />
        <Routes>
          {/* Admin panel — no Navbar/Footer */}
          <Route path="/admin/*" element={<AdminApp />} />

          {/* Public site with Layout */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/templates" element={<TemplatesPage />} />
            <Route path="/create" element={<CreateBiodataPage />} />
            <Route path="/preview" element={<PreviewPage />} />
            <Route path="/payment" element={<PaymentPage />} />
            <Route path="/success" element={<SuccessPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/referral" element={<ReferralPage />} />
            <Route path="/payout" element={<PayoutRequestPage />} />
            <Route path="/payouts" element={<PayoutRequestPage />} />
            <Route path="/referral/payout" element={<PayoutRequestPage />} />
            <Route path="/referral-payout" element={<PayoutRequestPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/terms-and-conditions" element={<TermsPage />} />
            <Route path="/refund-policy" element={<RefundPolicyPage />} />
            <Route path="/refund" element={<RefundPolicyPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/privacy-policy" element={<PrivacyPage />} />
            <Route path="/blog" element={<BlogListPage />} />
            <Route path="/blog/:slug" element={<BlogPostPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  )
}

export default App

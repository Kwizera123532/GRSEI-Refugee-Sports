/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { CmsProvider } from './context/CmsContext';
import { GoogleTagTracker } from './components/GoogleTagTracker';
import { Layout } from './components/Layout';
import { OfflineIndicator } from './components/PWAInstallButton';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { ProgrammesPage } from './pages/ProgrammesPage';
import { ImpactPage } from './pages/ImpactPage';
import { NewsPage } from './pages/NewsPage';
import { TalentUnboundPage } from './pages/TalentUnboundPage';
import { GalleryPage } from './pages/GalleryPage';
import { PartnerPage } from './pages/PartnerPage';
import { DonatePage } from './pages/DonatePage';
import { ContactPage } from './pages/ContactPage';
import { TransparencyPage } from './pages/TransparencyPage';
import { AdminPage } from './pages/AdminPage';
import { DeploymentPage } from './pages/DeploymentPage';
import { UnsubscribePage } from './pages/UnsubscribePage';
import { NotFoundPage } from './pages/NotFoundPage';

function NativeEntryRedirect() {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (Capacitor.isNativePlatform() && pathname === '/') {
      navigate('/talent-unbound', { replace: true });
    }
  }, [pathname, navigate]);

  return null;
}

export default function App() {
  return (
    <CmsProvider>
      <BrowserRouter>
        <NativeEntryRedirect />
        <GoogleTagTracker />
        <Layout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/our-work" element={<ProgrammesPage />} />
            <Route path="/programmes" element={<ProgrammesPage />} />
            <Route path="/impact" element={<ImpactPage />} />
            <Route path="/news" element={<NewsPage />} />
            <Route path="/talent-unbound" element={<TalentUnboundPage />} />
            <Route path="/gallery" element={<GalleryPage />} />
            <Route path="/partners" element={<PartnerPage />} />
            <Route path="/partner" element={<PartnerPage />} />
            <Route path="/donate" element={<DonatePage />} />
            <Route path="/transparency" element={<TransparencyPage />} />
            <Route path="/safeguarding" element={<TransparencyPage />} />
            <Route path="/privacy" element={<TransparencyPage />} />
            <Route path="/terms" element={<TransparencyPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/deployment" element={<DeploymentPage />} />
            <Route path="/unsubscribe" element={<UnsubscribePage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Layout>
        <OfflineIndicator />
      </BrowserRouter>
    </CmsProvider>
  );
}

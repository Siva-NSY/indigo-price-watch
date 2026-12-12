import { useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { MainLayout } from './layouts/MainLayout';
import { HomePage } from './pages/HomePage';
import { RouteDashboardPage } from './pages/RouteDashboardPage';
import { FlightAnalyticsPage } from './pages/FlightAnalyticsPage';
import { RouteAnalyticsPage } from './pages/RouteAnalyticsPage';

export function App() {
  const [providerMode, setProviderMode] = useState(null);

  return (
    <BrowserRouter>
      <MainLayout providerMode={providerMode}>
        <Routes>
          <Route path="/" element={<HomePage onHealthLoaded={setProviderMode} />} />
          <Route path="/routes/:id" element={<RouteDashboardPage />} />
          <Route path="/routes/:id/analytics" element={<RouteAnalyticsPage />} />
          <Route path="/flights/:id" element={<FlightAnalyticsPage />} />
        </Routes>
      </MainLayout>
    </BrowserRouter>
  );
}

export default App;

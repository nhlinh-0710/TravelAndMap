import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/AppLayout';
import { AuthProvider } from './context/AuthContext';
import { CommunityPage } from './pages/CommunityPage';
import { CompanionsPage } from './pages/CompanionsPage';
import { CurrencyPage } from './pages/CurrencyPage';
import { ExploreMapPage } from './pages/ExploreMapPage';
import { FlightsPage } from './pages/FlightsPage';
import { FoodGuidePage } from './pages/FoodGuidePage';
import { HomePage } from './pages/HomePage';
import { MysteryTravelPage } from './pages/MysteryTravelPage';
import { ToursPage } from './pages/ToursPage';
import { TripPlannerPage } from './pages/TripPlannerPage';

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/explore" element={<ExploreMapPage />} />
            <Route path="/tours" element={<ToursPage />} />
            <Route path="/planner" element={<TripPlannerPage />} />
            <Route path="/flights" element={<FlightsPage />} />
            <Route path="/mystery" element={<MysteryTravelPage />} />
            <Route path="/food" element={<FoodGuidePage />} />
            <Route path="/companions" element={<CompanionsPage />} />
            <Route path="/community" element={<CommunityPage />} />
            <Route path="/currency" element={<CurrencyPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

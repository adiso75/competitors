import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import AppLayout from './components/layout/AppLayout';
import Dashboard from './components/dashboard/Dashboard';
import CompetitorList from './components/competitors/CompetitorList';
import CompetitorDetail from './components/competitors/CompetitorDetail';
import { CompetitorProvider } from './context/CompetitorContext';
import { NewsProvider } from './context/NewsContext';

function App() {
  return (
    <CompetitorProvider>
      <NewsProvider>
        <Router>
          <AppLayout>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/competitors" element={<CompetitorList />} />
              <Route path="/competitor/:id" element={<CompetitorDetail />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AppLayout>
        </Router>
      </NewsProvider>
    </CompetitorProvider>
  );
}

export default App
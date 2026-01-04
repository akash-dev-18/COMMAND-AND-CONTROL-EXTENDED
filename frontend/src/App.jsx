import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';

import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Agents from './pages/Agents';
import AgentControl from './pages/AgentControl';
import Operations from './pages/Operations';
import Loot from './pages/Loot';
import Keystrokes from './pages/Keystrokes';
import Users from './pages/Users';

const PrivateRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return (
    <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-center text-accent-primary font-mono animate-pulse">
      <div className="mb-4 text-4xl">█ █ █</div>
      <div>INITIALIZING SECURE LINK...</div>
    </div>
  );
  return user ? children : <Navigate to="/login" />;
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={
            <PrivateRoute>
              <Layout />
            </PrivateRoute>
          }>
            <Route index element={<Dashboard />} />
            <Route path="agents" element={<Agents />} />
            <Route path="agents/:id" element={<AgentControl />} />
            <Route path="operations" element={<Operations />} />
            <Route path="loot" element={<Loot />} />
            <Route path="keystrokes" element={<Keystrokes />} />
            <Route path="users" element={<Users />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;

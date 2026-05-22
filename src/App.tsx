import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuthState } from "./components/contexts/UserContext";
import { ThemeProvider } from "./components/contexts/ThemeContext";
import Dashboard from "./pages/Dashboard";
import Document from "./pages/Document";
import AdminLogs from "./pages/AdminLogs";
import Login from "./pages/Login";
import Register from "./pages/Register";

// Типізуємо пропси для PrivateRoute
function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { state } = useAuthState();
  
  if (state.state === 'UNKNOWN') {
    return <div className="p-6 text-sm font-medium">Перевірка авторизації...</div>;
  }
  
  return state.state === 'SIGNED_IN' ? <>{children}</> : <Navigate to="/login" />;
}

// Типізуємо пропси для PublicRoute
function PublicRoute({ children }: { children: React.ReactNode }) {
  const { state } = useAuthState();
  return state.state === 'SIGNED_IN' ? <Navigate to="/dashboard" /> : <>{children}</>;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ThemeProvider>
          <Routes>
            {/* Публічні маршрути (для неавторизованих) */}
            <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
            <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
            
            {/* Приватні маршрути (доступні після входу) */}
            <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
            <Route path="/document/:id" element={<PrivateRoute><Document /></PrivateRoute>} />
            <Route path="/admin" element={<PrivateRoute><AdminLogs /></PrivateRoute>} />
            
            {/* Редірект за замовчуванням */}
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </ThemeProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
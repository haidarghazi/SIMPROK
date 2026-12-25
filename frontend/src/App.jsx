import React, { useEffect, useState } from 'react';
import { LoginPage } from './pages/LoginPage.jsx';
import { DashboardShell } from './pages/DashboardShell.jsx';
import {
  clearSession,
  fetchCurrentUser,
  getStoredToken,
  getStoredUser,
  logoutRequest,
} from './services/api.js';

export default function App() {
  const [user, setUser] = useState(() => getStoredUser());
  const [checkingSession, setCheckingSession] = useState(() => Boolean(getStoredToken()));
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    let active = true;

    async function verifyExistingSession() {
      const token = getStoredToken();
      if (!token) {
        if (active) setCheckingSession(false);
        return;
      }

      try {
        const res = await fetchCurrentUser();
        if (active && res?.data?.user) {
          setUser(res.data.user);
          if (window.location.pathname === '/' || window.location.pathname === '/login') {
            window.history.replaceState(null, '', res.data.redirectTo || '/');
          }
        }
      } catch {
        clearSession();
        if (active) {
          setUser(null);
          if (window.location.pathname !== '/login') {
            window.history.replaceState(null, '', '/login');
          }
        }
      } finally {
        if (active) setCheckingSession(false);
      }
    }

    verifyExistingSession();
    return () => {
      active = false;
    };
  }, []);

  function handleLoginSuccess({ user: loggedInUser, redirectTo }) {
    setUser(loggedInUser);
    if (redirectTo) {
      window.history.pushState(null, '', redirectTo);
    }
  }

  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      await logoutRequest();
    } catch {
      // Tetap bersihkan sesi lokal jika request logout gagal (mis. token kedaluwarsa)
    } finally {
      clearSession();
      setUser(null);
      setIsLoggingOut(false);
      window.history.pushState(null, '', '/login');
    }
  }

  if (checkingSession) {
    return (
      <div className="session-loader" role="status" aria-live="polite">
        <span className="spinner spinner-dark" aria-hidden="true" />
        <span>Memeriksa sesi login...</span>
      </div>
    );
  }

  if (!user) {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />;
  }

  return <DashboardShell user={user} onLogout={handleLogout} isLoggingOut={isLoggingOut} />;
}

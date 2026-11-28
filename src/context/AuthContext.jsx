// AuthContext - provides authentication state throughout the app.
import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { onAuthChange } from "../services/auth";
import { syncUser as syncUserApi } from "../services/api";

const AuthContext = createContext(null);

/**
 * How long to wait for Firebase to report an auth state before giving up
 * and treating the visitor as signed out.
 *
 * Without this the provider blocks the entire app on a promise that never
 * settles when Firebase is unreachable — offline, blocked by a network, or
 * pointed at a dead project — leaving a blank page with nothing to explain
 * it. Public pages should still render in that case.
 */
const AUTH_TIMEOUT_MS = 8000;

const getInitialLocalUser = () => {
  try {
    const raw = localStorage.getItem("livestock-demo-user");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.email === "demo@livestock.ai" && !parsed.role) {
        parsed.role = "admin";
      } else if (parsed?.email === "demo@livestock.ai" && parsed.role === "farmer") {
        parsed.role = "admin";
      }
      return parsed;
    }
    if (localStorage.getItem("livestock-demo-logged-out") !== "true") {
      const seeded = {
        uid: "demo_user_123",
        email: "demo@livestock.ai",
        displayName: "Demo Farmer",
        role: "admin",
        isDemo: true,
        authProvider: "demo",
      };
      localStorage.setItem("livestock-demo-user", JSON.stringify(seeded));
      return seeded;
    }
  } catch {
    // ignore storage errors
  }
  return null;
};

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(() => getInitialLocalUser());
  const [loading, setLoading] = useState(() => !getInitialLocalUser());
  const [error, setError] = useState(null);
  const resolvedRef = useRef(false);

  useEffect(() => {
    const settle = () => {
      resolvedRef.current = true;
      setLoading(false);
    };

    const timer = setTimeout(() => {
      if (resolvedRef.current) return;
      setError("Could not reach the authentication service.");
      settle();
    }, AUTH_TIMEOUT_MS);

    const unsubscribe = onAuthChange(async (user) => {
      try {
        if (user) {
          // Role is assigned by the backend; never trusted from the client.
          try {
            const syncResponse = await syncUserApi(user);
            user.role = syncResponse.role || "farmer";
          } catch {
            user.role = "farmer";
          }
        }
        setCurrentUser(user);
        setError(null);
      } catch (err) {
        setError(err.message);
        setCurrentUser(null);
      } finally {
        clearTimeout(timer);
        settle();
      }
    });

    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, []);

  const value = { currentUser, loading, error, isAuthenticated: !!currentUser };

  return (
    <AuthContext.Provider value={value}>
      {loading ? (
        <div className="app-loading" role="status" aria-live="polite">
          <div className="app-loading__card">
            <span className="spinner spinner--lg" />
            <p>Checking your session…</p>
          </div>
        </div>
      ) : (
        children
      )}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
};

export default AuthContext;

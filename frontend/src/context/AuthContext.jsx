/**
 * AuthContext — who is logged in.
 *
 * Any component can call useAuth() to get:
 *   user, login(), register(), logout(), updateMe()
 * The token is saved in localStorage so the elder stays logged in.
 */
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { getToken, setToken } from "../api/client";
import { authApi } from "../api/endpoints";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(getToken())); // checking saved token

  // On app start: if we have a saved token, ask the server who we are
  useEffect(() => {
    if (!getToken()) return;
    authApi
      .me()
      .then(setUser)
      .catch(() => setToken(null)) // token expired -> show login screen
      .finally(() => setLoading(false));
  }, []);

  const finishLogin = ({ access_token, user }) => {
    setToken(access_token);
    setUser(user);
  };

  const login = useCallback(async (username, password) => {
    finishLogin(await authApi.login(username, password));
  }, []);

  const register = useCallback(async (data) => {
    finishLogin(await authApi.register(data));
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  const updateMe = useCallback(async (changes) => {
    setUser(await authApi.updateMe(changes));
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateMe }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

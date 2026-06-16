import { createContext, useState, useEffect } from 'react';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedToken = localStorage.getItem('strathmart_token') || sessionStorage.getItem('strathmart_token');
    const storedUser = localStorage.getItem('strathmart_user') || sessionStorage.getItem('strathmart_user');
    if (storedToken && storedUser) {
      try {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
      } catch {
        localStorage.removeItem('strathmart_token');
        localStorage.removeItem('strathmart_user');
      }
    }
    setLoading(false);
  }, []);

  function login(newToken, userData, rememberMe = true) {
    const storage = rememberMe ? localStorage : sessionStorage;
    storage.setItem('strathmart_token', newToken);
    storage.setItem('strathmart_user', JSON.stringify(userData));
    setToken(newToken);
    setUser(userData);
  }

  function logout() {
    localStorage.removeItem('strathmart_token');
    localStorage.removeItem('strathmart_user');
    sessionStorage.removeItem('strathmart_token');
    sessionStorage.removeItem('strathmart_user');
    setToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, token, role: user?.role ?? null, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

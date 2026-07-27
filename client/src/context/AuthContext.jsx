import React, { createContext, useContext, useState, useEffect } from 'react';
import { loginUser as apiLogin } from '../api';

const AuthContext = createContext();

export const DEMO_USERS = {
  student: { user_code: 'std1001', password: 'password123', label: 'دانشجو', role: 'STUDENT' },
  specialist: { user_code: 'exp2001', password: 'password123', label: 'کارشناس آموزش', role: 'SPECIALIST' },
  supervisor: { user_code: 'sup3001', password: 'password123', label: 'سرپرست آموزش', role: 'SUPERVISOR' },
  admin: { user_code: 'adm4001', password: 'password123', label: 'ادمین سیستم', role: 'ADMIN' },
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem('user_data');
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('token') || null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (token) {
      localStorage.setItem('token', token);
    } else {
      localStorage.removeItem('token');
    }
  }, [token]);

  useEffect(() => {
    if (user) {
      localStorage.setItem('user_data', JSON.stringify(user));
    } else {
      localStorage.removeItem('user_data');
    }
  }, [user]);

  const login = async (user_code, password) => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiLogin(user_code, password);
      if (data && data.token) {
        setToken(data.token);
        setUser(data.user);
        return data;
      } else {
        throw new Error('پاسخ سرور معتبر نیست.');
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'خطا در ورود به سامانه';
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user_data');
  };

  const quickLogin = async (roleKey) => {
    const credentials = DEMO_USERS[roleKey];
    if (credentials) {
      return await login(credentials.user_code, credentials.password);
    }
  };

  const role = user?.role || null;

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        role,
        loading,
        error,
        login,
        logout,
        quickLogin,
        isAuthenticated: Boolean(user && token),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;

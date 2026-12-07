import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getRefreshToken, setSessionHandlers, setTokens } from '../services/api';
import * as API from '../services/endpoints';
import { unregisterPush } from '../services/notifications';
import { showInfo } from '../utils/toast';

const KEYS = { access: 'access_token', refresh: 'refresh_token', user: 'auth_user' };
const OLD_KEYS = ['auth_token']; // single-token version of the app, cleaned up on logout

const AuthContext = createContext(null);

const saveTokens = ({ accessToken, refreshToken }) =>
  AsyncStorage.multiSet([
    [KEYS.access, accessToken],
    [KEYS.refresh, refreshToken],
  ]);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true); // true until stored login is checked

  const clearSession = useCallback(async () => {
    setTokens(null);
    setUser(null);
    await AsyncStorage.multiRemove([...Object.values(KEYS), ...OLD_KEYS]);
  }, []);

  const startSession = async ({ accessToken, refreshToken, user: u }) => {
    setTokens({ accessToken, refreshToken });
    setUser(u);
    await saveTokens({ accessToken, refreshToken });
    await AsyncStorage.setItem(KEYS.user, JSON.stringify(u));
  };

  // Logout: revoke the refresh token on the server (best effort), then clear the device
  const logout = useCallback(async () => {
    const refreshToken = getRefreshToken();
    await unregisterPush(); // needs the access token, so before revoking
    if (refreshToken) await API.logoutUser(refreshToken).catch(() => {});
    await clearSession();
  }, [clearSession]);

  useEffect(() => {
    setSessionHandlers({
      onTokensRefreshed: saveTokens, // api.js refreshed the tokens → keep storage in sync
      onSessionExpired: () => {
        clearSession();
        showInfo('Session expired', 'Please log in again');
      },
    });

    // Auth persistence: restore the saved session when the app starts
    (async () => {
      try {
        const stored = Object.fromEntries(await AsyncStorage.multiGet(Object.values(KEYS)));
        if (stored[KEYS.refresh]) {
          setTokens({ accessToken: stored[KEYS.access], refreshToken: stored[KEYS.refresh] });
          if (stored[KEYS.user]) setUser(JSON.parse(stored[KEYS.user])); // show the app right away
          // Confirm the session is valid. If the access token expired, api.js refreshes it automatically.
          const { user: fresh } = await API.getMe();
          setUser(fresh);
        }
      } catch {
        // Session over → onSessionExpired already logged out. Offline → keep the cached user.
      } finally {
        setInitializing(false);
      }
    })();
  }, [clearSession]);

  const login = async (email, password) => {
    await startSession(await API.loginUser({ email: email.trim(), password }));
  };

  const register = async (name, email, password) => {
    await startSession(await API.registerUser({ name: name.trim(), email: email.trim(), password }));
  };

  const value = useMemo(
    () => ({ user, initializing, login, register, logout }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [user, initializing, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

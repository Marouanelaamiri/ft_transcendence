import {
  createContext,
  useContext,
  useEffect,
  useReducer,
  useState,
  type ReactNode,
} from "react";

import { API_BASE_URL } from "../features/workspace/config/api";
import { getMyAvatar } from "../features/user/services/userService";

type User = {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  twoFactorEnabled: boolean;
  globalRole: "SUPER_ADMIN" |  "USER";
  status: "ACTIVE" | "BANNED" | "DELETED";
};

type AuthState = {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
};

type AuthAction =
  | { type: "auth/start" }
  | { type: "auth/success"; payload: User }
  | { type: "auth/update-user"; payload: User }
  | { type: "auth/unavailable" }
  | { type: "logout" }
  | { type: "auth/failure" };

type AuthContextValue = AuthState & {
  startAuth: () => void;
  loginSuccess: (user: User) => void;
  logout: () => void;
  authFailure: () => void;
  updateUser: (user: User) => void;
  avatarImageUrl: string | null;
  setAvatarImageUrl: (url: string | null) => void;
};

type AuthProviderProps = {
  children: ReactNode;
};

const initialState: AuthState = {
  user: null,
  isAuthenticated: false,
  isLoading: true,
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function reducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case "auth/start":
      return { ...state, isLoading: true };

    case "auth/success":
      return {
        user: action.payload,
        isAuthenticated: true,
        isLoading: false,
      };
    case "auth/unavailable":
      return { ...state, isLoading: false };
    case "auth/update-user":
      return {
        ...state,
        user: action.payload,
      };
    case "logout":
    case "auth/failure":
      return {
        user: null,
        isAuthenticated: false,
        isLoading: false,
      };

    default:
      return state;
  }
}

function AuthProvider({ children }: AuthProviderProps) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [avatarImageUrl, setAvatarImageUrl] = useState<string | null>(null);

  // Restore the session when the application starts.
  useEffect(function () {
    async function checkUserAuth() {
      dispatch({ type: "auth/start" });

      try {
        const response = await fetch(`${API_BASE_URL}/auth/me`, {
          credentials: "include",
        });

        if (response.status === 401) {
          dispatch({ type: "auth/failure" });
          return;
        }

        if (!response.ok) {
          dispatch({ type: "auth/unavailable" });
          return;
        }

        const user: User = await response.json();
        dispatch({
          type: "auth/success",
          payload: user,
        });
      } catch {
        dispatch({ type: "auth/unavailable" });
      }
    }
    checkUserAuth();
  }, []);

  // Load the user's avatar.

  useEffect(
    function () {
      if (!state.isAuthenticated) {
        setAvatarImageUrl(null);
        return;
      }

      getMyAvatar()
        .then((blob) => {
          setAvatarImageUrl(URL.createObjectURL(blob));
        })
        .catch(() => {
          setAvatarImageUrl(null);
        });
    },
    [state.isAuthenticated, state.user?.id],
  );

  function updateUser(user: User) {
    dispatch({ type: "auth/update-user", payload: user });
  }

  function startAuth() {
    dispatch({ type: "auth/start" });
  }

  function loginSuccess(user: User) {
    dispatch({ type: "auth/success", payload: user });
  }

  async function logout() {
    try {
      await fetch(`${API_BASE_URL}/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } catch {
      // Backend may be unavailable, but local logout must still happen.
    } finally {
      setAvatarImageUrl(null);
      dispatch({ type: "logout" });
    }
  }

  function authFailure() {
    setAvatarImageUrl(null);
    dispatch({ type: "auth/failure" });
  }

  return (
    <AuthContext.Provider
      value={{
        ...state,
        startAuth,
        loginSuccess,
        logout,
        authFailure,
        updateUser,
        avatarImageUrl,
        setAvatarImageUrl,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
}

export { AuthProvider, useAuth };

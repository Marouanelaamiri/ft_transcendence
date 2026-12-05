import {
  createContext,
  useContext,
  useEffect,
  useReducer,
  type ReactNode,
} from "react";

import { API_BASE_URL } from "../features/workspace/config/api";
import { apiFetch } from "../components/lib/apiFetch";

type User = {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  twoFactorEnabled: boolean;
  globalRole: "SUPER_ADMIN" | "USER";
  status: "ACTIVE" | "BANNED";
  banReason: string | null;
  bannedAt: string | null;
};

type UserUpdate = Partial<
  Pick<User, "name" | "avatarUrl" | "twoFactorEnabled">
>;

type AuthState = {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
};

type AuthAction =
  | { type: "auth/start" }
  | { type: "auth/success"; payload: User }
  | { type: "auth/update-user"; payload: UserUpdate }
  | { type: "auth/unavailable" }
  | { type: "logout" }
  | { type: "auth/failure" };

type AuthContextValue = AuthState & {
  startAuth: () => void;
  loginSuccess: (user: User) => void;
  logout: () => void;
  authFailure: () => void;
  updateUser: (user: UserUpdate) => void;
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
      if (!state.user) return state;

      return {
        ...state,
        user: {
          ...state.user,
          ...action.payload,
        },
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

  // restore the session when the application starts.
  useEffect(function () {
    async function checkUserAuth() {
      dispatch({ type: "auth/start" });

      try {
        const response = await fetch(`${API_BASE_URL}/auth/me`, {
          credentials: "include",
        });

        if (response.status === 401 || response.status === 403) {
          const data = await response
            .clone()
            .json()
            .catch(() => null);

          if (data?.code === "USER_BANNED") {
            if (window.location.pathname !== "/banned") {
              window.location.replace("/banned");
            }

            dispatch({ type: "auth/unavailable" });
            return;
          }

          // No valid session. Do not redirect from public pages.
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

  function updateUser(user: UserUpdate) {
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
      dispatch({ type: "logout" });
    }
  }

  function authFailure() {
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

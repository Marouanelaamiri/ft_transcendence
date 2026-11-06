import {
  createContext,
  useContext,
  useEffect,
  useReducer,
  useState,
  type ReactNode,
} from "react";

import { API_BASE_URL } from "../features/workspace/config/api";
import { getMyAvatar } from "../features/account/services/accountService";

type User = {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  twoFactorEnabled: boolean;
};

type AuthState = {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
};

type AuthAction =
  | { type: "auth/start" }
  | { type: "auth/success"; payload: { user: User; accessToken: string } }
  | { type: "auth/update-user"; payload: User }
  | { type: "auth/unavailable" }
  | { type: "logout" }
  | { type: "auth/failure" };

type AuthContextValue = AuthState & {
  startAuth: () => void;
  loginSuccess: (user: User, accessToken: string) => void;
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
  accessToken: null,
  isAuthenticated: false,
  isLoading: false,
};

function getInitialState(): AuthState {
  const savedAuth = localStorage.getItem("auth");

  if (savedAuth) {
    try {
      const { user, accessToken } = JSON.parse(savedAuth);

      if (user && accessToken) {
        return {
          user,
          accessToken,
          isAuthenticated: false,
          isLoading: true,
        };
      }
    } catch {
      localStorage.removeItem("auth");
    }
  }
  return initialState;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function reducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case "auth/start":
      return { ...state, isLoading: true };

    case "auth/success":
      return {
        user: action.payload.user,
        accessToken: action.payload.accessToken,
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
        accessToken: null,
        isAuthenticated: false,
        isLoading: false,
      };

    default:
      return state;
  }
}

function AuthProvider({ children }: AuthProviderProps) {
  const [state, dispatch] = useReducer(reducer, initialState, getInitialState);
  const [avatarImageUrl, setAvatarImageUrl] = useState<string | null>(null);

  useEffect(function () {
    function handleStorage(event: StorageEvent) {
      if (event.key === "auth" && event.newValue === null) {
        setAvatarImageUrl(null);
        dispatch({ type: "auth/failure" });
      }
    }

    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  useEffect(function () {
    async function checkUserAuth() {
      dispatch({ type: "auth/start" });
      const savedAuth = localStorage.getItem("auth");
      if (!savedAuth) {
        dispatch({ type: "auth/failure" });
        return;
      }

      const { accessToken } = JSON.parse(savedAuth);
      try {
        const response = await fetch(`${API_BASE_URL}/auth/me`, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        });

        if (response.status === 401) {
          localStorage.removeItem("auth");
          dispatch({ type: "auth/failure" });
          return;
        }

        if (!response.ok) {
          dispatch({ type: "auth/unavailable" });
          return;
        }

        const user = await response.json();
        if (localStorage.getItem("auth") !== savedAuth) {
          return;
        }
        dispatch({
          type: "auth/success",
          payload: {
            user,
            accessToken,
          },
        });

        localStorage.setItem("auth", JSON.stringify({ user, accessToken }));
      } catch {
        dispatch({ type: "auth/unavailable" });
        console.error("Check authentication failed");
      }
    }
    checkUserAuth();
  }, []);

  useEffect(
    function () {
      if (!state.accessToken) {
        setAvatarImageUrl(null);
        return;
      }

      getMyAvatar(state.accessToken)
        .then((blob) => {
          setAvatarImageUrl(URL.createObjectURL(blob));
        })
        .catch(() => {
          setAvatarImageUrl(null);
        });
    },
    [state.accessToken],
  );

  function updateUser(user: User) {
    if (!state.accessToken) return;

    localStorage.setItem(
      "auth",
      JSON.stringify({
        user,
        accessToken: state.accessToken,
      }),
    );

    dispatch({ type: "auth/update-user", payload: user });
  }

  function startAuth() {
    dispatch({ type: "auth/start" });
  }

  function loginSuccess(user: User, accessToken: string) {
    localStorage.setItem("auth", JSON.stringify({ user, accessToken }));
    dispatch({ type: "auth/success", payload: { user, accessToken } });
  }

  function logout() {
    localStorage.removeItem("auth");
    setAvatarImageUrl(null);
    dispatch({ type: "logout" });
  }

  function authFailure() {
    localStorage.removeItem("auth");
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

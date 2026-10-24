import { createContext, useContext, useReducer, type ReactNode } from "react";

type User = {
  id: string;
  name: string;
  email: string;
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
  | { type: "logout" }
  | { type: "auth/failure" };

type AuthContextValue = AuthState & {
  startAuth: () => void;
  loginSuccess: (user: User, accessToken: string) => void;
  logout: () => void;
  authFailure: () => void;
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
  const [state, dispatch] = useReducer(reducer, initialState);

  function startAuth() {
    dispatch({ type: "auth/start" });
  }

  function loginSuccess(user: User, accessToken: string) {
    dispatch({ type: "auth/success", payload: { user, accessToken } });
  }

  function logout() {
    dispatch({ type: "logout" });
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

import { createContext, useContext, useReducer, type ReactNode } from "react";

type User = {
  id: string;
  name: string;
  email: string;
};

type AuthState = {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
};

type AuthAction =
  | { type: "auth/start" }
  | { type: "auth/success"; payload: User }
  | { type: "logout" }
  | { type: "auth/failure" };

type AuthContextValue = AuthState & {
  startAuth: () => void;
  loginSuccess: (user: User) => void;
  logout: () => void;
  authFailure: () => void;
};

type AuthProviderProps = {
  children: ReactNode;
};

const initialState: AuthState = {
  user: null,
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
        user: action.payload,
        isAuthenticated: true,
        isLoading: false,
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

  function startAuth() {
    dispatch({ type: "auth/start" });
  }

  function loginSuccess(user: User) {
    dispatch({ type: "auth/success", payload: user });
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

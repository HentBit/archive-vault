import { createContext, ReactNode, useContext, useReducer, useEffect, useState } from "react";
import { User, onAuthStateChanged } from "firebase/auth";
import { auth } from "../../firebase/config"; 

type AuthActions = { type: 'SIGN_IN', payload: { user: User } } | { type: 'SIGN_OUT' }

type AuthState = {
  state: 'SIGNED_IN'
  currentUser: User;
} | {
  state: 'SIGNED_OUT'
} | {
  state: 'UNKNOWN'
};

const AuthReducer = (state: AuthState, action: AuthActions): AuthState => {
  switch (action.type) {
    case "SIGN_IN":
      return {
        state: 'SIGNED_IN',
        currentUser: action.payload.user,
      };
    case "SIGN_OUT":
      return {
        state: 'SIGNED_OUT',
      };
    default:
      return state;
  }
}

type AuthContextProps = {
  state: AuthState
  dispatch: (value: AuthActions) => void
}

export const AuthContext = createContext<AuthContextProps>({ 
  state: { state: 'UNKNOWN' }, 
  dispatch: () => {} 
});

const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [state, dispatch] = useReducer(AuthReducer, { state: 'UNKNOWN' });
  const [loading, setLoading] = useState(true); 

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        dispatch({ type: "SIGN_IN", payload: { user: firebaseUser } });
      } else {
        dispatch({ type: "SIGN_OUT" });
      }
      setLoading(false); // Перевірка завершена
    });

    return () => unsubscribe();
  }, []);

  return (
    <AuthContext.Provider value={{ state, dispatch }}>
      {}
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', fontFamily: 'sans-serif' }}>
          <h3>Завантаження конфігурації курсової...</h3>
        </div>
      ) : (
        children
      )}
    </AuthContext.Provider>
  );
};

const useAuthState = () => {
  const { state } = useContext(AuthContext);
  return {
    state,
  };
};

const useSignIn = () => {
  const { dispatch } = useContext(AuthContext)
  return {
    signIn: (user: User) => {
      dispatch({ type: "SIGN_IN", payload: { user } })
    }
  }
}

const useSignOut = () => {
  const { dispatch } = useContext(AuthContext)
  return {
    signOut: () => {
      dispatch({ type: "SIGN_OUT" })
    }
  }
}

export { useAuthState, useSignIn, useSignOut, AuthProvider };
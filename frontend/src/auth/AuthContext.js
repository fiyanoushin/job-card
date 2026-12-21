import { createContext, useContext } from 'react'

/** { user, checking, signIn(email, password), signUp({ name, email, password, signupCode }), signOut() } */
export const AuthContext = createContext(null)

export function useAuth() {
  return useContext(AuthContext)
}

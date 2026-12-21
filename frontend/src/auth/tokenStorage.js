// The login token is kept in the browser so staff stay signed in after a refresh.
const KEY = 'jobcard.token'

export const getToken = () => localStorage.getItem(KEY)
export const setToken = (token) => localStorage.setItem(KEY, token)
export const clearToken = () => localStorage.removeItem(KEY)

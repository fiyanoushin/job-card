import apiClient from './client'

export async function login(loginName, password) {
  const { data } = await apiClient.post('/auth/login/', { login: loginName, password })
  return data // { token, user }
}

export async function logout() {
  await apiClient.post('/auth/logout/')
}

export async function getMe() {
  const { data } = await apiClient.get('/auth/me/')
  return data
}

export async function register({ name, email, password, signupCode }) {
  const { data } = await apiClient.post('/auth/register/', { name, email, password, signup_code: signupCode })
  return data // { token, user }
}

/** { signup_code_required } */
export async function getAuthConfig() {
  const { data } = await apiClient.get('/auth/config/')
  return data
}

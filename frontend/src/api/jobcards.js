import apiClient from './client'

// Every call to /api/jobcards/ goes through these functions.

export async function listJobCards({ search = '', page = 1 } = {}) {
  const params = { page }
  if (search) params.search = search
  const { data } = await apiClient.get('/jobcards/', { params })
  return data // { count, next, previous, results }
}

export async function getJobCard(id) {
  const { data } = await apiClient.get(`/jobcards/${id}/`)
  return data
}

export async function createJobCard(jobCard) {
  const { data } = await apiClient.post('/jobcards/', jobCard)
  return data
}

export async function updateJobCard(id, jobCard) {
  const { data } = await apiClient.put(`/jobcards/${id}/`, jobCard)
  return data
}

export async function deleteJobCard(id) {
  await apiClient.delete(`/jobcards/${id}/`)
}

/** Turn an Axios error into a short message for the screen. */
export function errorMessage(error) {
  if (!error.response) return 'Cannot reach the server. Is the backend running?'
  if (error.response.status === 404) return 'Job card not found.'
  if (error.response.status === 401) return 'Your login has ended. Please log in again.'
  if (error.response.status === 429) return 'Too many attempts. Please wait a minute and try again.'
  if (error.response.status >= 500) return 'Server error. Please check the backend terminal.'
  return 'Please correct the highlighted fields.'
}

/** Complaint list for the dropdowns: [{ id, name, complaints: [{ id, name }] }] */
export async function getComplaintCatalog() {
  const { data } = await apiClient.get('/complaint-categories/')
  return data
}

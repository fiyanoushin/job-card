import { Link, Route, Routes, useParams } from 'react-router-dom'
import RequireAuth from './auth/RequireAuth'
import Layout from './components/Layout'
import LoginPage from './pages/LoginPage'
import SignupPage from './pages/SignupPage'
import JobCardForm from './pages/JobCardForm'
import JobCardList from './pages/JobCardList'
import JobCardView from './pages/JobCardView'

// A new key per job card makes React start the form fresh instead of reusing old state.
function EditJobCard() {
  const { id } = useParams()
  return <JobCardForm key={id} />
}

function NotFound() {
  return <p>Page not found. <Link to="/">Go to job cards</Link></p>
}

export default function App() {
  return (
    <Routes>
      <Route path="login" element={<LoginPage />} />
      <Route path="signup" element={<SignupPage />} />
      {/* Everything else needs a staff login. */}
      <Route element={<RequireAuth />}>
        <Route element={<Layout />}>
          <Route index element={<JobCardList />} />
          <Route path="jobcards/new" element={<JobCardForm key="new" />} />
          <Route path="jobcards/:id" element={<JobCardView />} />
          <Route path="jobcards/:id/edit" element={<EditJobCard />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Route>
    </Routes>
  )
}

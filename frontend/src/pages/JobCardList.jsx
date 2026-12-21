import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { errorMessage, listJobCards } from '../api/jobcards'
import { formatDate } from '../utils/format'

const PAGE_SIZE = 20 // matches REST_FRAMEWORK['PAGE_SIZE'] in the backend

export default function JobCardList() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const search = params.get('search') || ''
  const page = Number(params.get('page')) || 1

  const [query, setQuery] = useState(search)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  // Which search+page the current `data` belongs to; loading until it matches.
  const requestKey = `${search}|${page}`
  const [loadedKey, setLoadedKey] = useState(null)
  const loading = loadedKey !== requestKey

  // Wait until typing pauses before searching.
  useEffect(() => {
    if (query === search) return
    const timer = setTimeout(() => setParams(query ? { search: query } : {}), 350)
    return () => clearTimeout(timer)
  }, [query, search, setParams])

  useEffect(() => {
    let ignore = false
    listJobCards({ search, page })
      .then((result) => { if (!ignore) { setData(result); setError('') } })
      .catch((err) => { if (!ignore) setError(errorMessage(err)) })
      .finally(() => { if (!ignore) setLoadedKey(`${search}|${page}`) })
    return () => { ignore = true }
  }, [search, page])

  const totalPages = data ? Math.max(1, Math.ceil(data.count / PAGE_SIZE)) : 1

  function goToPage(next) {
    setParams({ ...(search ? { search } : {}), page: String(next) })
  }

  return (
    <section>
      <div className="page-header">
        <h1>Job cards</h1>
        <input
          type="search"
          className="search"
          placeholder="Search by JC No., name, phone, reg. no. or model"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus
        />
      </div>

      {error && <div className="alert">{error}</div>}

      <div className="card table-wrap">
        <table className="list-table">
          <thead>
            <tr>
              <th>JC No.</th>
              <th>Date</th>
              <th>Customer</th>
              <th>Phone</th>
              <th>Reg. No.</th>
              <th>Model</th>
              <th className="num">Complaints</th>
              <th>Delivery</th>
            </tr>
          </thead>
          <tbody>
            {data?.results.map((card) => (
              <tr key={card.id} className="clickable" onClick={() => navigate(`/jobcards/${card.id}`)}>
                <td><Link to={`/jobcards/${card.id}`} onClick={(e) => e.stopPropagation()}>{card.jc_number}</Link></td>
                <td>{formatDate(card.date)}</td>
                <td>{card.customer_name}</td>
                <td>{card.customer_phone}</td>
                <td className="mono">{card.registration_number}</td>
                <td>{card.vehicle_model}</td>
                <td className="num">{card.complaint_count}</td>
                <td>{formatDate(card.delivery_date)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {!loading && data?.results.length === 0 && (
          <div className="empty">
            {search ? <>No job cards match “{search}”.</> : <>No job cards yet. <Link to="/jobcards/new">Create the first one</Link>.</>}
          </div>
        )}
        {loading && !data && <div className="empty">Loading…</div>}
      </div>

      {data && data.count > PAGE_SIZE && (
        <div className="pagination">
          <button className="button" disabled={page <= 1} onClick={() => goToPage(page - 1)}>← Previous</button>
          <span>Page {page} of {totalPages} · {data.count} job cards</span>
          <button className="button" disabled={page >= totalPages} onClick={() => goToPage(page + 1)}>Next →</button>
        </div>
      )}
    </section>
  )
}

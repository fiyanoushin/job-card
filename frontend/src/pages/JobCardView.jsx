import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { deleteJobCard, errorMessage, getJobCard } from '../api/jobcards'
import { AUTHORIZATION_TEXT, SHOP_NAME } from '../constants'
import { formatAmount, formatDate, formatMoney, formatTime } from '../utils/format'

const PRINTED_ROWS = 18 // the paper card has 18 complaint rows


export default function JobCardView() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [card, setCard] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    getJobCard(id).then(setCard).catch((err) => setError(errorMessage(err)))
  }, [id])

  async function handleDelete() {
    if (!window.confirm(`Delete job card ${card.jc_number}? This cannot be undone.`)) return
    try {
      await deleteJobCard(id)
      navigate('/')
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  if (error) return <div className="alert">{error} <Link to="/">Back to list</Link></div>
  if (!card) return <p className="muted">Loading…</p>

  const blankRows = Math.max(0, PRINTED_ROWS - card.items.length)

  return (
    <section>
      <div className="page-header no-print">
        <h1>{card.jc_number}</h1>
        <div className="actions">
          <Link to="/" className="button">← Back</Link>
          <button className="button danger" onClick={handleDelete}>Delete</button>
          <Link to={`/jobcards/${id}/edit`} className="button">Edit</Link>
          <button className="button primary" onClick={() => window.print()}>Print</button>
        </div>
      </div>

      <div className="sheet-scroll">
      <article className="sheet">
        <div className="sheet-brand">
          {SHOP_NAME ? <>{SHOP_NAME}<small>Job Card</small></> : 'Service Job Card'}
        </div>

        {/*
          One table for the header, complaints and authorization so their
          column lines meet, as on the paper card. Seven shared columns,
          widths measured from the printed card:
            Sr | Customer.. | ..Reg label | Jobs Done | Est. Cost | JC label | value
        */}
        <table className="sheet-table main">
          <colgroup>
            <col style={{ width: '7.3%' }} />
            <col style={{ width: '27%' }} />
            <col style={{ width: '11.7%' }} />
            <col style={{ width: '15.1%' }} />
            <col style={{ width: '10.8%' }} />
            <col style={{ width: '7.4%' }} />
            <col style={{ width: '20.7%' }} />
          </colgroup>
          <tbody>
            <tr>
              <td colSpan={2} rowSpan={5} className="customer">
                <div className="label center">Customer Name &amp; Address</div>
                <strong>{card.customer_name}</strong>
                <div className="pre">{card.customer_address}</div>
              </td>
              <td className="label">Reg. No.</td>
              <td colSpan={2} className="mono">{card.registration_number}</td>
              <td className="label middle" rowSpan={3}>JC No.</td>
              <td className="middle jc" rowSpan={3}>{card.jc_number}</td>
            </tr>
            <tr><td className="label">Frame No.</td><td colSpan={2} className="mono">{card.frame_number}</td></tr>
            <tr><td className="label">Engine No.</td><td colSpan={2} className="mono">{card.engine_number}</td></tr>
            <tr>
              <td className="label">Kms</td><td colSpan={2}>{card.kilometres ?? ''}</td>
              <td className="label">Date</td><td>{formatDate(card.date)}</td>
            </tr>
            <tr>
              <td className="label">Key No.</td><td colSpan={2}>{card.key_number}</td>
              <td className="label">Model</td><td>{card.vehicle_model}</td>
            </tr>
            <tr>
              <td colSpan={2}><span className="label">Tel. Off.</span> {card.customer_phone}</td>
              <td colSpan={3} />
              <td className="label">Colour</td><td>{card.colour}</td>
            </tr>

            <tr className="rows-head">
              <th>Sr. No.</th>
              <th colSpan={2}>Customer Complaint/Observation</th>
              <th>Jobs Done</th>
              <th>Est. Cost</th>
              <th colSpan={2}>Remark</th>
            </tr>
            {card.items.map((item) => (
              <tr key={item.id} className="row">
                <td className="center">{item.sr_no}</td>
                <td colSpan={2}>
                  <div className="pre">{item.complaint}</div>
                  {item.category && <div className="category">{item.category}</div>}
                </td>
                <td className="pre">{item.jobs_done}</td>
                <td className="num">{formatAmount(item.estimated_cost)}</td>
                <td colSpan={2} className="pre">{item.remark}</td>
              </tr>
            ))}
            {Array.from({ length: blankRows }, (_, i) => (
              <tr key={`blank-${i}`} className="row blank">
                <td className="center">{card.items.length + i + 1}</td>
                <td colSpan={2} /><td /><td /><td colSpan={2} />
              </tr>
            ))}
            <tr className="total-row">
              <td colSpan={4} className="right label">Total estimate</td>
              <td className="num"><strong>{formatAmount(card.total_estimated_cost)}</strong></td>
              <td colSpan={2} />
            </tr>

            <tr><th colSpan={7} className="auth-title">Customer Authorization</th></tr>
            <tr>
              <td colSpan={4} className="terms">
                {AUTHORIZATION_TEXT}
                {!card.customer_authorized && <div className="not-authorized no-print">Not yet authorized by the customer.</div>}
              </td>
              <td colSpan={3} className="sign">
                <div className="sign-inner">
                  <div>Date: {formatDate(card.authorization_date)}</div>
                  {card.customer_signature
                    ? <img src={card.customer_signature} alt="Customer signature" />
                    : <div className="sign-space" />}
                  <div className="label">Signature of customer/His Agent</div>
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        <table className="sheet-table foot">
          <colgroup>
            <col style={{ width: '13.2%' }} /><col style={{ width: '14%' }} />
            <col style={{ width: '6.5%' }} /><col style={{ width: '11%' }} />
            <col style={{ width: '9%' }} /><col style={{ width: '17%' }} />
            <col style={{ width: '9.5%' }} /><col style={{ width: '19.8%' }} />
          </colgroup>
          <tbody>
            <tr>
              <td className="label">Delivery Date</td><td className="center">{formatDate(card.delivery_date)}</td>
              <td className="label">Time</td><td className="center nowrap">{formatTime(card.delivery_time)}</td>
              <td className="label">Helmet</td>
              <td className="nowrap">
                Yes <span className="box">{card.helmet ? '✓' : ''}</span>
                <span className="gap" />
                No <span className="box">{card.helmet ? '' : '✓'}</span>
              </td>
              <td className="label">Advance</td><td>{formatMoney(card.advance_amount)}</td>
            </tr>
          </tbody>
        </table>
      </article>
      </div>
    </section>
  )
}

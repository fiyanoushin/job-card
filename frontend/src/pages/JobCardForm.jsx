import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { createJobCard, errorMessage, getJobCard, updateJobCard } from '../api/jobcards'
import ComplaintRows from '../components/ComplaintRows'
import SignaturePad from '../components/SignaturePad'
import { AUTHORIZATION_TEXT, emptyItem } from '../constants'
import { today } from '../utils/format'


function blankJobCard() {
  return {
    date: today(),
    customer_name: '', customer_address: '', customer_phone: '',
    registration_number: '', frame_number: '', engine_number: '', kilometres: '',
    key_number: '', vehicle_model: '', colour: '',
    items: [emptyItem()],
    customer_authorized: false, authorization_date: '', customer_signature: '',
    delivery_date: '', delivery_time: '', helmet: false, advance_amount: '',
  }
}

/** API data -> form values (null becomes '' so inputs stay controlled). */
function toForm(card) {
  const form = { ...blankJobCard() }
  for (const key of Object.keys(form)) {
    if (key === 'items') continue
    form[key] = card[key] ?? form[key]
  }
  form.delivery_time = card.delivery_time ? card.delivery_time.slice(0, 5) : ''
  form.items = card.items.map((item) => ({
    complaint: item.complaint, category: item.category, jobs_done: item.jobs_done,
    estimated_cost: item.estimated_cost ?? '', remark: item.remark,
  }))
  return form
}

/** Form values -> API data (empty optional values become null). */
function toPayload(form) {
  const orNull = (value) => (value === '' ? null : value)
  return {
    ...form,
    kilometres: orNull(form.kilometres),
    authorization_date: orNull(form.authorization_date),
    delivery_date: orNull(form.delivery_date),
    delivery_time: orNull(form.delivery_time),
    advance_amount: form.advance_amount === '' ? '0' : form.advance_amount,
    items: form.items.map((item) => ({ ...item, estimated_cost: orNull(item.estimated_cost) })),
  }
}

export default function JobCardForm() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()

  const [form, setForm] = useState(isEdit ? null : blankJobCard())
  const [jcNumber, setJcNumber] = useState('')
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!isEdit) return
    getJobCard(id)
      .then((card) => { setForm(toForm(card)); setJcNumber(card.jc_number) })
      .catch((err) => setMessage(errorMessage(err)))
  }, [id, isEdit])

  if (!form) {
    return message ? <div className="alert">{message}</div> : <p className="muted">Loading…</p>
  }

  const set = (field) => (event) => {
    const { type, checked, value } = event.target
    setForm((prev) => ({ ...prev, [field]: type === 'checkbox' ? checked : value }))
  }

  function setAuthorized(event) {
    const checked = event.target.checked
    setForm((prev) => ({
      ...prev,
      customer_authorized: checked,
      authorization_date: checked && !prev.authorization_date ? today() : prev.authorization_date,
    }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setErrors({})
    setMessage('')
    try {
      const saved = isEdit ? await updateJobCard(id, toPayload(form)) : await createJobCard(toPayload(form))
      navigate(`/jobcards/${saved.id}`)
    } catch (err) {
      setMessage(errorMessage(err))
      if (err.response?.status === 400) setErrors(err.response.data)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } finally {
      setSaving(false)
    }
  }

  // A text input with its label and any error from the API.
  const field = (name, label, { className = '', ...props } = {}) => (
    <label className="field">
      <span>{label}{props.required && ' *'}</span>
      <input
        value={form[name]}
        onChange={set(name)}
        className={`${className} ${errors[name] ? 'invalid' : ''}`.trim()}
        {...props}
      />
      {errors[name] && <span className="error">{errors[name][0]}</span>}
    </label>
  )

  // `items` errors are either one message for the whole list or one object per row.
  const itemErrors = Array.isArray(errors.items) && typeof errors.items[0] === 'object' ? errors.items : []
  const itemsMessage = Array.isArray(errors.items) && typeof errors.items[0] === 'string' ? errors.items[0] : ''

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="page-header">
        <h1>{isEdit ? `Edit ${jcNumber}` : 'New job card'}</h1>
        <div className="actions">
          <Link to={isEdit ? `/jobcards/${id}` : '/'} className="button">Cancel</Link>
          <button type="submit" className="button primary" disabled={saving}>
            {saving ? 'Saving…' : 'Save job card'}
          </button>
        </div>
      </div>

      {message && <div className="alert">{message}</div>}
      {errors.non_field_errors && <div className="alert">{errors.non_field_errors[0]}</div>}

      <div className="grid-2">
        <fieldset className="card">
          <legend>Customer</legend>
          {field('customer_name', 'Customer name', { required: true, autoFocus: !isEdit })}
          <label className="field">
            <span>Address</span>
            <textarea rows={3} value={form.customer_address} onChange={set('customer_address')} />
          </label>
          {field('customer_phone', 'Phone', { type: 'tel', inputMode: 'tel' })}
        </fieldset>

        <fieldset className="card">
          <legend>Job card</legend>
          <div className="grid-2 tight">
            <label className="field">
              <span>JC No.</span>
              <input value={jcNumber || 'Created when saved'} disabled />
            </label>
            {field('date', 'Date', { type: 'date', required: true })}
            {field('kilometres', 'Kms', { type: 'number', min: 0, inputMode: 'numeric' })}
            {field('key_number', 'Key No.')}
          </div>
        </fieldset>
      </div>

      <fieldset className="card">
        <legend>Vehicle</legend>
        <div className="grid-3">
          {field('registration_number', 'Reg. No.', { required: true, placeholder: 'KL 11 AB 1234', className: 'upper' })}
          {field('vehicle_model', 'Model')}
          {field('colour', 'Colour')}
          {field('frame_number', 'Frame No.')}
          {field('engine_number', 'Engine No.')}
        </div>
      </fieldset>

      <fieldset className="card">
        <legend>Complaints and jobs</legend>
        {itemsMessage && <div className="error">{itemsMessage}</div>}
        <ComplaintRows items={form.items} onChange={(items) => setForm((prev) => ({ ...prev, items }))} errors={itemErrors} />
      </fieldset>

      <div className="grid-2">
        <fieldset className="card">
          <legend>Customer authorization</legend>
          <p className="terms">{AUTHORIZATION_TEXT}</p>
          <label className="check">
            <input type="checkbox" checked={form.customer_authorized} onChange={setAuthorized} />
            Customer has read and agreed to the above
          </label>
          {field('authorization_date', 'Authorization date', { type: 'date' })}
          <div className="field">
            <span>Signature of customer / agent</span>
            <SignaturePad
              value={form.customer_signature}
              onChange={(signature) => setForm((prev) => ({ ...prev, customer_signature: signature }))}
            />
            {errors.customer_signature && <span className="error">{errors.customer_signature[0]}</span>}
          </div>
        </fieldset>

        <fieldset className="card">
          <legend>Delivery</legend>
          <div className="grid-2 tight">
            {field('delivery_date', 'Delivery date', { type: 'date' })}
            {field('delivery_time', 'Time', { type: 'time' })}
          </div>
          {field('advance_amount', 'Advance (₹)', { type: 'number', min: 0, step: '0.01', inputMode: 'decimal' })}
          <div className="field">
            <span>Helmet</span>
            <div className="radio-row">
              <label className="check">
                <input type="radio" name="helmet" checked={form.helmet} onChange={() => setForm((p) => ({ ...p, helmet: true }))} /> Yes
              </label>
              <label className="check">
                <input type="radio" name="helmet" checked={!form.helmet} onChange={() => setForm((p) => ({ ...p, helmet: false }))} /> No
              </label>
            </div>
          </div>
        </fieldset>
      </div>

      <div className="form-footer">
        <Link to={isEdit ? `/jobcards/${id}` : '/'} className="button">Cancel</Link>
        <button type="submit" className="button primary" disabled={saving}>
          {saving ? 'Saving…' : 'Save job card'}
        </button>
      </div>
    </form>
  )
}

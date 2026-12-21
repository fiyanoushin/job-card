import { useEffect, useMemo, useState } from 'react'
import { getComplaintCatalog } from '../api/jobcards'
import { emptyItem } from '../constants'
import { formatMoney } from '../utils/format'
import Combobox from './Combobox'

/**
 * Editable list of complaint rows. Each row is a block whose fields wrap to
 * fit the available width (no sideways scrolling).
 *
 * Category and complaint come from the list in the database (editable in the
 * admin). Picking a category narrows the complaint list; picking a complaint
 * fills in its category. Anything not in the list can still be typed.
 *
 * `errors` is DRF's per-row error list: [{ complaint: ['...'] }, {}, ...]
 */
export default function ComplaintRows({ items, onChange, errors = [] }) {
  const [catalog, setCatalog] = useState([])
  const [catalogError, setCatalogError] = useState(false)

  useEffect(() => {
    getComplaintCatalog().then(setCatalog).catch(() => setCatalogError(true))
  }, [])

  const categoryOptions = useMemo(() => catalog.map((c) => ({ label: c.name })), [catalog])
  const allComplaints = useMemo(
    () => catalog.flatMap((c) => c.complaints.map((x) => ({ label: x.name, group: c.name }))),
    [catalog],
  )

  function complaintOptions(category) {
    const inCategory = allComplaints.filter((o) => o.group === category)
    return inCategory.length ? inCategory : allComplaints // unknown/empty category: show everything
  }

  function update(index, changes) {
    onChange(items.map((item, i) => (i === index ? { ...item, ...changes } : item)))
  }

  function changeCategory(index, category) {
    const { complaint } = items[index]
    const newList = allComplaints.filter((o) => o.group === category)
    const pickedFromList = allComplaints.some((o) => o.label === complaint)
    const fitsNewCategory = newList.some((o) => o.label === complaint)
    // Switching to another listed category clears a complaint picked from a
    // different category. Typed (custom) complaints are always kept.
    const clear = newList.length > 0 && pickedFromList && !fitsNewCategory
    update(index, clear ? { category, complaint: '' } : { category })
  }

  function remove(index) {
    onChange(items.filter((_, i) => i !== index))
  }

  const total = items.reduce((sum, item) => sum + (Number(item.estimated_cost) || 0), 0)

  return (
    <div className="complaints">
      {catalogError && (
        <p className="muted small">The complaint list could not be loaded. You can still type complaints.</p>
      )}

      {items.map((item, index) => {
        const rowErrors = errors[index] || {}
        const fieldId = (name) => `item-${index}-${name}`
        return (
          <div className="complaint" key={index}>
            <div className="complaint-head">
              <span className="sr">{index + 1}</span>
              <button
                type="button"
                className="button small danger"
                onClick={() => remove(index)}
                disabled={items.length === 1}
                title={items.length === 1 ? 'At least one complaint is needed' : 'Remove this complaint'}
              >
                Remove
              </button>
            </div>

            <div className="complaint-grid">
              <div className="field area-category">
                <label htmlFor={fieldId('category')}>Category</label>
                <Combobox
                  id={fieldId('category')}
                  value={item.category}
                  onChange={(value) => changeCategory(index, value)}
                  options={categoryOptions}
                  placeholder="All categories"
                />
              </div>

              <div className="field area-complaint">
                <label htmlFor={fieldId('complaint')}>Customer complaint / observation *</label>
                <Combobox
                  id={fieldId('complaint')}
                  value={item.complaint}
                  onChange={(value) => update(index, { complaint: value })}
                  onSelect={(option) => update(index, { complaint: option.label, category: option.group })}
                  options={complaintOptions(item.category)}
                  placeholder="Search or type a complaint"
                  invalid={Boolean(rowErrors.complaint)}
                />
                {rowErrors.complaint && <span className="error">{rowErrors.complaint[0]}</span>}
              </div>

              <label className="field area-cost" htmlFor={fieldId('cost')}>
                <span>Est. cost (₹)</span>
                <input
                  id={fieldId('cost')}
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  value={item.estimated_cost}
                  onChange={(e) => update(index, { estimated_cost: e.target.value })}
                  className={rowErrors.estimated_cost ? 'invalid' : ''}
                />
                {rowErrors.estimated_cost && <span className="error">{rowErrors.estimated_cost[0]}</span>}
              </label>

              <label className="field area-jobs" htmlFor={fieldId('jobs')}>
                <span>Jobs done</span>
                <textarea
                  id={fieldId('jobs')}
                  rows={2}
                  value={item.jobs_done}
                  onChange={(e) => update(index, { jobs_done: e.target.value })}
                />
              </label>

              <label className="field area-remark" htmlFor={fieldId('remark')}>
                <span>Remark</span>
                <textarea
                  id={fieldId('remark')}
                  rows={2}
                  value={item.remark}
                  onChange={(e) => update(index, { remark: e.target.value })}
                />
              </label>
            </div>
          </div>
        )
      })}

      <div className="complaints-footer">
        <button type="button" className="button" onClick={() => onChange([...items, emptyItem()])}>
          + Add complaint
        </button>
        <div className="total">
          <span className="muted">Total estimate</span>
          <strong>{formatMoney(total) || '₹0.00'}</strong>
        </div>
      </div>
    </div>
  )
}

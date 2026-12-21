import { useEffect, useId, useRef, useState } from 'react'

/**
 * Text box with a searchable list that opens right under it.
 * Any value can be typed; the list only helps.
 *
 * options:  [{ label: 'Brake Pads Worn', group: 'Brakes' }, ...]  (group is optional)
 * onSelect: called with the whole option when one is picked from the list
 *           (onChange is also called with its label).
 */
export default function Combobox({ id, value, onChange, onSelect, options, placeholder, invalid }) {
  const listId = useId()
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const inputRef = useRef(null)
  const listRef = useRef(null)

  const typed = value.trim().toLowerCase()
  const exactMatch = options.some((o) => o.label.toLowerCase() === typed)
  // Show everything when empty or when the box already holds a listed value;
  // otherwise every typed word must appear in the label or its group.
  const words = typed.split(/\s+/).filter(Boolean)
  const shown = !typed || exactMatch
    ? options
    : options.filter((o) => {
      const text = `${o.label} ${o.group || ''}`.toLowerCase()
      return words.every((w) => text.includes(w))
    })

  // Keep the highlighted option visible while moving with the arrow keys.
  useEffect(() => {
    if (active < 0 || !listRef.current) return
    listRef.current.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [active])

  function choose(option) {
    onChange(option.label)
    onSelect?.(option)
    setOpen(false)
    setActive(-1)
  }

  function onKeyDown(event) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setOpen(true)
      setActive((i) => Math.min(i + 1, shown.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((i) => Math.max(i - 1, 0))
    } else if (event.key === 'Enter' && open && active >= 0 && shown[active]) {
      event.preventDefault()
      choose(shown[active])
    } else if (event.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div className="combo">
      <input
        id={id}
        ref={inputRef}
        value={value}
        onChange={(e) => { onChange(e.target.value); setOpen(true); setActive(-1) }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
        className={invalid ? 'invalid' : ''}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        autoComplete="off"
        placeholder={placeholder}
      />
      <button
        type="button"
        className="combo-toggle"
        tabIndex={-1}
        aria-label="Show list"
        // mousedown + preventDefault keeps focus in the input
        onMouseDown={(e) => { e.preventDefault(); setOpen((o) => !o); inputRef.current.focus() }}
      >
        ▾
      </button>
      {open && (
        <ul className="combo-list" id={listId} role="listbox" ref={listRef}>
          {shown.length === 0 && <li className="combo-empty">No match: what you typed will be saved as it is.</li>}
          {shown.map((option, i) => {
            const newGroup = option.group && option.group !== shown[i - 1]?.group
            return [
              newGroup && <li key={`g-${option.group}`} className="combo-group" role="presentation">{option.group}</li>,
              <li
                key={`${option.group || ''}|${option.label}`}
                data-index={i}
                role="option"
                aria-selected={option.label === value}
                className={`${i === active ? 'active' : ''} ${option.label === value ? 'selected' : ''}`.trim()}
                onMouseDown={(e) => { e.preventDefault(); choose(option) }}
                onMouseEnter={() => setActive(i)}
              >
                {option.label}
              </li>,
            ]
          })}
        </ul>
      )}
    </div>
  )
}

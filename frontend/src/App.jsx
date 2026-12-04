import { useEffect, useState } from 'react'
import './index.css'

// Relative URL: in the container nginx proxies /api -> backend:8000, in dev Vite does.
const api = (path, opts = {}) =>
  fetch('/api' + path, { headers: { 'Content-Type': 'application/json' }, ...opts })

// Swagger and phpMyAdmin are published on their own host ports (see docker-compose.yml).
const host = window.location.hostname
const FILTERS = { All: () => true, Active: (it) => !it.done, Done: (it) => it.done }

export default function App() {
  const [items, setItems] = useState([])
  const [title, setTitle] = useState('')
  const [filter, setFilter] = useState('All')
  const [apiUp, setApiUp] = useState(false)

  const load = () => api('/items').then((r) => r.json()).then(setItems)
  useEffect(() => {
    load()
    api('/health').then((r) => setApiUp(r.ok)).catch(() => setApiUp(false))
  }, [])

  const add = async (e) => {
    e.preventDefault()
    await api('/items', { method: 'POST', body: JSON.stringify({ title }) })
    setTitle('')
    load()
  }
  const toggle = (it) =>
    api(`/items/${it.id}`, { method: 'PUT', body: JSON.stringify({ title: it.title, done: !it.done }) }).then(load)
  const remove = (it) => api(`/items/${it.id}`, { method: 'DELETE' }).then(load)

  const shown = items.filter(FILTERS[filter])
  const doneCount = items.filter((it) => it.done).length

  return (
    <>
      <nav className="nav">
        <div className="nav-inner">
          <div className="brand">Task<span>Board</span></div>
          <div className="nav-links">
            <a href="/">Tasks</a>
            <a href={`http://${host}:8000/docs`} target="_blank" rel="noreferrer">API Docs</a>
            <a href={`http://${host}:8081`} target="_blank" rel="noreferrer">phpMyAdmin</a>
          </div>
          <div className="status" title="GET /api/health">
            <span className={`dot ${apiUp ? 'up' : ''}`} /> API {apiUp ? 'online' : 'offline'}
          </div>
        </div>
      </nav>

      <main className="container">
        <section className="card">
          <h1>My tasks</h1>
          <p className="subtitle">React → Nginx → FastAPI → MySQL</p>

          <form className="add" onSubmit={add}>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What needs doing?" aria-label="New task" required />
            <button className="btn">Add</button>
          </form>

          <div className="tabs">
            {Object.keys(FILTERS).map((f) => (
              <button key={f} className={`tab ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>{f}</button>
            ))}
          </div>

          <ul className="list">
            {shown.map((it) => (
              <li key={it.id} className={`item ${it.done ? 'done' : ''}`}>
                <input type="checkbox" checked={it.done} onChange={() => toggle(it)} aria-label={`Mark ${it.title} done`} />
                <span>{it.title}</span>
                <button className="btn btn-ghost" onClick={() => remove(it)}>Delete</button>
              </li>
            ))}
            {shown.length === 0 && <li className="empty">Nothing here yet.</li>}
          </ul>

          <p className="footer">{doneCount} of {items.length} done</p>
        </section>
      </main>
    </>
  )
}

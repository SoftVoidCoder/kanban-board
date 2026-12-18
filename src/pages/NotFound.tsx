import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="page">
      <h1>404</h1>
      <p>Такой страницы нет.</p>
      <Link to="/boards">К списку досок</Link>
    </div>
  )
}

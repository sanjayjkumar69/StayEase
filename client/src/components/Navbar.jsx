import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand">
          StayEase
        </Link>

        <div className="nav-links">
          <Link to="/">Apartments</Link>

          {user ? (
            <>
              {user.role === 'Landlord' ? (
                <Link to="/owner">Owner Dashboard</Link>
              ) : (
                <Link to="/tenant">My Requests</Link>
              )}
              <span style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>
                Hi, {user.name}
              </span>
              <button onClick={handleLogout} className="btn btn-outline">
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-outline">
                Login
              </Link>
              <Link to="/register" className="btn btn-primary">
                Register
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
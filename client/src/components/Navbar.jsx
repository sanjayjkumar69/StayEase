import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showAbout, setShowAbout] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <>
      <nav className="navbar">
        <div className="navbar-inner">
          <button
            type="button"
            className="brand"
            onClick={() => setShowAbout(true)}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: 0,
            }}
          >
            StayEase
          </button>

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

      {showAbout && (
        <div
          onClick={() => setShowAbout(false)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '16px',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: '#fff',
              borderRadius: '12px',
              padding: '24px',
              maxWidth: '420px',
              width: '100%',
              boxShadow: '0 10px 25px rgba(0, 0, 0, 0.15)',
              textAlign: 'left',
            }}
          >
            <h2 style={{ color: '#0f766e', marginTop: 0, marginBottom: '10px' }}>
              About StayEase
            </h2>
            <p style={{ color: '#374151', lineHeight: 1.5, marginBottom: '14px' }}>
              StayEase is a simple apartment rental platform connecting landlords and
              tenants. Landlords can list properties and manage incoming requests,
              while tenants can browse and request rentals seamlessly.
            </p>
            <p style={{ color: '#111827', fontWeight: 500, marginBottom: '20px' }}>
              Contact:{' '}
              <a
                href="mailto:stayease.dev1@gmail.com"
                style={{ color: '#0f766e' }}
              >
                stayease.dev1@gmail.com
              </a>
            </p>
            <button
              type="button"
              onClick={() => setShowAbout(false)}
              className="btn btn-primary"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
}
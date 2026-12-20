import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';

export default function TenantDashboard() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchRequests = async () => {
      try {
        setLoading(true);
        const res = await api.get('/requests/my-requests');
        setRequests(res.data.filter((req) => req.property !== null));
      } catch (err) {
        setError('Failed to load your rental requests.');
      } finally {
        setLoading(false);
      }
    };
    fetchRequests();
  }, []);

  return (
    <div className="container" style={{ maxWidth: '860px' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '1.25rem',
        }}
      >
        <h1 style={{ fontSize: '1.75rem' }}>My Rental Requests</h1>
        <Link to="/" className="btn btn-primary">
          Browse Apartments
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <p style={{ color: 'var(--muted)' }}>Loading your requests...</p>
      ) : requests.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '2.5rem' }}>
          <p style={{ color: 'var(--muted)', marginBottom: '1rem' }}>
            You haven&apos;t sent any rental requests yet.
          </p>
          <Link to="/" className="btn btn-outline">
            Explore Listings
          </Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {requests.map((req) => (
            <div key={req._id} className="card">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: '1rem',
                  marginBottom: '0.5rem',
                }}
              >
                <div>
                  <h3 style={{ fontSize: '1.15rem' }}>
                    {req.property?.title || 'Apartment'}
                  </h3>
                  <p style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>
                    {req.property?.location}
                    {req.property?.price
                      ? ` • ₹${Number(req.property.price).toLocaleString('en-IN')}/mo`
                      : ''}
                  </p>
                </div>
                <span className={`badge badge-${(req.status || 'pending').toLowerCase()}`}>
                  {req.status}
                </span>
              </div>

              <p
                style={{
                  fontSize: '0.92rem',
                  color: '#334155',
                  marginBottom: '0.75rem',
                }}
              >
                <strong>Your message:</strong> {req.message}
              </p>

              {req.property?._id && (
                <Link
                  to={`/properties/${req.property._id}`}
                  className="btn btn-outline"
                  style={{ padding: '0.35rem 0.75rem', fontSize: '0.82rem' }}
                >
                  View Apartment
                </Link>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
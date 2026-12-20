import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';

export default function Home() {
  const [properties, setProperties] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchProperties = async (query = '') => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get('/properties', {
        params: query ? { search: query } : {},
      });

      const trimmedQuery = query.trim().toLowerCase();
      if (trimmedQuery) {
        const filtered = res.data
          .filter(
            (p) =>
              p.title?.toLowerCase().includes(trimmedQuery) ||
              p.location?.toLowerCase().includes(trimmedQuery) ||
              p.description?.toLowerCase().includes(trimmedQuery)
          )
          .sort((a, b) => {
            const aMatch =
              a.location?.toLowerCase().includes(trimmedQuery) ||
              a.title?.toLowerCase().includes(trimmedQuery);
            const bMatch =
              b.location?.toLowerCase().includes(trimmedQuery) ||
              b.title?.toLowerCase().includes(trimmedQuery);
            return Number(bMatch) - Number(aMatch);
          });
        setProperties(filtered);
      } else {
        setProperties(res.data);
      }
    } catch (err) {
      setError('Failed to load apartments. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProperties();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchProperties(search.trim());
  };

  return (
    <div className="container">
      <div style={{ marginBottom: '2rem', textAlign: 'center' }}>
        <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>
          Find Your Next Apartment
        </h1>
        <p style={{ color: 'var(--muted)', marginBottom: '1.25rem' }}>
          Browse verified rentals and send requests directly to property owners.
        </p>

        <form
          onSubmit={handleSearch}
          style={{
            display: 'flex',
            gap: '0.5rem',
            maxWidth: '520px',
            margin: '0 auto',
          }}
        >
          <input
            type="text"
            className="form-control"
            placeholder="Search by city, title, or keyword..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button type="submit" className="btn btn-primary">
            Search
          </button>
          {search && (
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => {
                setSearch('');
                fetchProperties('');
              }}
            >
              Clear
            </button>
          )}
        </form>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <p style={{ textAlign: 'center', color: 'var(--muted)' }}>
          Loading apartments...
        </p>
      ) : properties.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '2.5rem' }}>
          <p style={{ color: 'var(--muted)' }}>No apartments found.</p>
        </div>
      ) : (
        <div className="grid">
          {properties.map((property) => (
            <div
              key={property._id}
              className="card"
              style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: '0.5rem',
                }}
              >
                <h3 style={{ fontSize: '1.15rem' }}>{property.title}</h3>
                <span className={`badge badge-${property.status || 'available'}`}>
                  {property.status || 'available'}
                </span>
              </div>

              <p style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>
                {property.location}
              </p>

              <p style={{ fontSize: '0.92rem', color: '#334155', flexGrow: 1 }}>
                {property.description?.length > 110
                  ? `${property.description.slice(0, 110)}...`
                  : property.description}
              </p>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingTop: '0.75rem',
                  borderTop: '1px solid var(--border)',
                }}
              >
                <span style={{ fontWeight: 700, fontSize: '1.1rem', color: 'var(--primary)' }}>
                  ₹{Number(property.price).toLocaleString('en-IN')}/mo
                </span>
                <Link
                  to={`/properties/${property._id}`}
                  className="btn btn-outline"
                >
                  View Details
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
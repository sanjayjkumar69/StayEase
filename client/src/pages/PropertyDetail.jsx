import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';

export default function PropertyDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [property, setProperty] = useState(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  useEffect(() => {
    const fetchProperty = async () => {
      try {
        const res = await api.get(`/properties/${id}`);
        setProperty(res.data);
      } catch (err) {
        setFeedback({ type: 'error', text: 'Failed to load property details.' });
      } finally {
        setLoading(false);
      }
    };
    fetchProperty();
  }, [id]);

  const handleRequest = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }

    try {
      setSubmitting(true);
      setFeedback({ type: '', text: '' });
      await api.post('/requests', {
        propertyId: property._id,
        message: message.trim() || 'I am interested in renting this apartment.',
      });
      setFeedback({
        type: 'success',
        text: 'Rental request sent! Track it in My Requests.',
      });
      setMessage('');
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Could not send rental request.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="container">
        <p style={{ color: 'var(--muted)' }}>Loading apartment details...</p>
      </div>
    );
  }

  if (!property) {
    return (
      <div className="container">
        <div className="alert alert-error">Apartment not found.</div>
        <Link to="/" className="btn btn-outline">
          Back to Listings
        </Link>
      </div>
    );
  }

  return (
    <div className="container" style={{ maxWidth: '820px' }}>
      <Link
        to="/"
        className="btn btn-outline"
        style={{ marginBottom: '1.25rem' }}
      >
        &larr; Back to Apartments
      </Link>

      <div className="card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: '1rem',
            marginBottom: '1rem',
          }}
        >
          <div>
            <h1 style={{ fontSize: '1.75rem', marginBottom: '0.25rem' }}>
              {property.title}
            </h1>
            <p style={{ color: 'var(--muted)' }}>{property.location}</p>
          </div>
          <span className={`badge badge-${property.isAvailable ? 'available' : 'unavailable'}`}>
            {property.isAvailable ? 'Available' : 'Unavailable'}
          </span>
        </div>

        <p
          style={{
            fontSize: '1.4rem',
            fontWeight: 700,
            color: 'var(--primary)',
            marginBottom: '1.25rem',
          }}
        >
          ₹{Number(property.price).toLocaleString('en-IN')}/month
        </p>

        <div
          style={{
            borderTop: '1px solid var(--border)',
            borderBottom: '1px solid var(--border)',
            padding: '1.25rem 0',
            marginBottom: '1.5rem',
          }}
        >
          <h3 style={{ marginBottom: '0.5rem' }}>Description</h3>
          <p style={{ color: '#334155', whiteSpace: 'pre-line' }}>
            {property.description}
          </p>
        </div>

        {feedback.text && (
          <div className={`alert alert-${feedback.type}`}>{feedback.text}</div>
        )}

        {!property.isAvailable ? (
          <div className="alert alert-error">
            This apartment is currently unavailable.
          </div>
        ) : user?.role === 'Landlord' ? (
          <p style={{ color: 'var(--muted)', fontSize: '0.92rem' }}>
            You are logged in as an owner. Switch to a tenant account to send a
            rental request.
          </p>
        ) : (
          <form onSubmit={handleRequest}>
            <h3 style={{ marginBottom: '0.75rem' }}>Send a Rental Request</h3>
            <div className="form-group">
              <label htmlFor="message">Message to Owner</label>
              <textarea
                id="message"
                rows="3"
                className="form-control"
                placeholder="Share your preferred move-in date or any questions..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </div>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {user
                ? submitting
                  ? 'Sending...'
                  : 'Request to Rent'
                : 'Login to Request'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
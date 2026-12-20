import { useState, useEffect } from 'react';
import api from '../api';

export default function OwnerDashboard() {
  const [properties, setProperties] = useState([]);
  const [requests, setRequests] = useState([]);
  const [form, setForm] = useState({
    title: '',
    location: '',
    price: '',
    description: '',
    features: '',
  });
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [aiLoading, setAiLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const loadData = async () => {
    try {
      setLoading(true);
      const [propRes, reqRes] = await Promise.all([
        api.get('/properties/my-listings'),
        api.get('/requests/my-properties'),
      ]);
      setProperties(propRes.data);
      setRequests(reqRes.data);
    } catch (err) {
      setFeedback({ type: 'error', text: 'Failed to load dashboard data.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleEditClick = (property) => {
    setEditingId(property._id);
    setForm({
      title: property.title,
      location: property.location,
      price: property.price,
      description: property.description,
      features: '',
    });
    setFeedback({ type: '', text: '' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setForm({ title: '', location: '', price: '', description: '', features: '' });
    setFeedback({ type: '', text: '' });
  };

  const handleGenerateAI = async () => {
    if (!form.features.trim()) {
      setFeedback({
        type: 'error',
        text: 'Enter some Key Features first so AI can generate a description.',
      });
      return;
    }

    try {
      setAiLoading(true);
      setFeedback({ type: '', text: '' });
      const res = await api.post('/ai/generate-description', {
        title: form.title,
        location: form.location,
        price: form.price,
        keywords: form.features,
      });
      setForm((prev) => ({ ...prev, description: res.data.description }));
      setFeedback({ type: 'success', text: 'AI description generated!' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Could not generate description right now.',
      });
    } finally {
      setAiLoading(false);
    }
  };

  const handleCreateProperty = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setFeedback({ type: '', text: '' });

      const payload = {
        title: form.title,
        location: form.location,
        price: Number(form.price),
        description: form.description,
      };

      if (editingId) {
        await api.put(`/properties/${editingId}`, payload);
        setFeedback({ type: 'success', text: 'Apartment updated successfully!' });
        setEditingId(null);
      } else {
        await api.post('/properties', payload);
        setFeedback({ type: 'success', text: 'Apartment listed successfully!' });
      }

      setForm({ title: '', location: '', price: '', description: '', features: '' });
      loadData();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to save apartment.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteProperty = async (id) => {
    try {
      await api.delete(`/properties/${id}`);
      loadData();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Could not delete listing.',
      });
    }
  };

  const handleUpdateRequest = async (id, status) => {
    try {
      await api.patch(`/requests/${id}/status`, { status });
      setFeedback({ type: 'success', text: `Request ${status.toLowerCase()}!` });
      loadData();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Could not update request status.',
      });
    }
  };

  return (
    <div className="container">
      <h1 style={{ fontSize: '1.75rem', marginBottom: '1.25rem' }}>
        Owner Dashboard
      </h1>

      {feedback.text && (
        <div className={`alert alert-${feedback.type}`}>{feedback.text}</div>
      )}

      {/* Add / Edit Property Form */}
      <div className="card" style={{ marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.25rem', marginBottom: '1rem' }}>
          {editingId ? 'Edit Apartment Listing' : 'List a New Apartment'}
        </h2>
        <form onSubmit={handleCreateProperty}>
          <div
            className="grid"
            style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}
          >
            <div className="form-group">
              <label htmlFor="title">Title</label>
              <input
                id="title"
                name="title"
                type="text"
                className="form-control"
                placeholder="e.g., Sunny 2BHK near Metro"
                required
                value={form.title}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="location">Location</label>
              <input
                id="location"
                name="location"
                type="text"
                className="form-control"
                placeholder="e.g., Kakkanad, Kochi"
                required
                value={form.location}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="price">Monthly Rent (₹)</label>
              <input
                id="price"
                name="price"
                type="number"
                className="form-control"
                placeholder="e.g., 18000"
                required
                min="1"
                value={form.price}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="features">Key Features (for AI description)</label>
            <input
              id="features"
              name="features"
              type="text"
              className="form-control"
              placeholder="e.g., Balcony, covered parking, semi-furnished, Wi-Fi ready"
              value={form.features}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <label htmlFor="description">Description</label>
              <button
                type="button"
                className="btn btn-outline"
                style={{ padding: '0.3rem 0.7rem', fontSize: '0.82rem' }}
                onClick={handleGenerateAI}
                disabled={aiLoading}
              >
                {aiLoading ? 'Generating...' : '✨ Generate with AI'}
              </button>
            </div>
            <textarea
              id="description"
              name="description"
              rows="4"
              className="form-control"
              placeholder="Describe the apartment or click Generate with AI..."
              required
              value={form.description}
              onChange={handleChange}
            />
          </div>

          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting
                ? editingId ? 'Updating...' : 'Listing...'
                : editingId ? 'Update Listing' : 'Add Listing'}
            </button>
            {editingId && (
              <button
                type="button"
                className="btn btn-outline"
                onClick={handleCancelEdit}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      {loading ? (
        <p style={{ color: 'var(--muted)' }}>Loading your dashboard...</p>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: '1.5rem',
          }}
        >
          {/* Owner Listings */}
          <div>
            <h2 style={{ fontSize: '1.25rem', marginBottom: '0.9rem' }}>
              My Listings ({properties.length})
            </h2>
            {properties.length === 0 ? (
              <div className="card">
                <p style={{ color: 'var(--muted)' }}>
                  You haven&apos;t listed any apartments yet.
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {properties.map((p) => (
                  <div key={p._id} className="card">
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        marginBottom: '0.4rem',
                      }}
                    >
                      <h3>{p.title}</h3>
                      <span className={`badge badge-${p.isAvailable ? 'available' : 'unavailable'}`}>
                        {p.isAvailable ? 'available' : 'unavailable'}
                      </span>
                    </div>
                    <p style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>
                      {p.location} • ₹{Number(p.price).toLocaleString('en-IN')}/mo
                    </p>
                    <div style={{ marginTop: '0.75rem', display: 'flex', gap: '0.5rem' }}>
                      <button
                        className="btn btn-outline"
                        style={{ padding: '0.35rem 0.75rem', fontSize: '0.82rem' }}
                        onClick={() => handleEditClick(p)}
                      >
                        Edit
                      </button>
                      <button
                        className="btn btn-danger"
                        style={{ padding: '0.35rem 0.75rem', fontSize: '0.82rem' }}
                        onClick={() => handleDeleteProperty(p._id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Incoming Rental Requests */}
          <div>
            <h2 style={{ fontSize: '1.25rem', marginBottom: '0.9rem' }}>
              Incoming Requests ({requests.length})
            </h2>
            {requests.length === 0 ? (
              <div className="card">
                <p style={{ color: 'var(--muted)' }}>
                  No rental requests received yet.
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {requests.map((req) => (
                  <div key={req._id} className="card">
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: '0.4rem',
                      }}
                    >
                      <strong>{req.property?.title || 'Apartment'}</strong>
                      <span className={`badge badge-${req.status.toLowerCase()}`}>
                        {req.status}
                      </span>
                    </div>
                    <p style={{ fontSize: '0.88rem', color: 'var(--muted)' }}>
                      From: {req.tenant?.name || 'Tenant'} ({req.tenant?.email})
                    </p>
                    <p style={{ fontSize: '0.92rem', margin: '0.5rem 0' }}>
                      &ldquo;{req.message}&rdquo;
                    </p>

                    {req.status === 'Pending' && (
                      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                        <button
                          className="btn btn-success"
                          style={{ padding: '0.35rem 0.75rem', fontSize: '0.82rem' }}
                          onClick={() => handleUpdateRequest(req._id, 'Accepted')}
                        >
                          Approve
                        </button>
                        <button
                          className="btn btn-danger"
                          style={{ padding: '0.35rem 0.75rem', fontSize: '0.82rem' }}
                          onClick={() => handleUpdateRequest(req._id, 'Rejected')}
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
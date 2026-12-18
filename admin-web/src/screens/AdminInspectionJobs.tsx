import React, { useState, useEffect } from 'react';

const API_BASE = process.env.REACT_APP_API_URL || 'https://landfinder-api.fly.dev';

interface AdminUser {
  id: string;
  name: string;
  role: 'ADMIN' | 'SENIOR_ADMIN' | 'SUPER_ADMIN';
  email: string;
}

interface InspectionJob {
  id: string;
  user_id: string;
  property_id: string;
  verification_type: string;
  amount_paid: string;
  status: string;
  inspection_notes: string | null;
  created_at: string;
  completed_at: string | null;
  requester_name?: string;
  requester_phone?: string;
  property_address?: string;
  property_title?: string;
}

interface AdminInspectionJobsProps {
  adminUser: AdminUser;
}

export const AdminInspectionJobs: React.FC<AdminInspectionJobsProps> = ({ adminUser }) => {
  const [jobs, setJobs] = useState<InspectionJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedJob, setSelectedJob] = useState<InspectionJob | null>(null);
  const [notes, setNotes] = useState('');
  const [completing, setCompleting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => { loadJobs(); }, []);

  const loadJobs = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE}/kyc/inspections`, {
        headers: { 'x-admin-key': process.env.REACT_APP_ADMIN_KEY || 'landfinder-admin' }
      });
      if (!res.ok) throw new Error('Failed to load inspection jobs');
      const data = await res.json();
      setJobs(data.jobs || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load jobs');
    } finally {
      setLoading(false);
    }
  };

  const handleMarkComplete = async () => {
    if (!selectedJob) return;
    if (!notes.trim()) {
      alert('Please add inspection notes before marking complete.');
      return;
    }
    setCompleting(true);
    try {
      const res = await fetch(`${API_BASE}/kyc/inspections/${selectedJob.id}/complete`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-key': process.env.REACT_APP_ADMIN_KEY || 'landfinder-admin'
        },
        body: JSON.stringify({ notes, adminName: adminUser.name })
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to complete inspection');
      }
      setSuccessMsg(`Inspection for job ${selectedJob.id.slice(0, 8)}... marked complete.`);
      setSelectedJob(null);
      setNotes('');
      await loadJobs();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setCompleting(false);
    }
  };

  const formatAmount = (amount: string) =>
    `₦${parseFloat(amount).toLocaleString()}`;

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' });

  const getTypeLabel = (type: string) => {
    if (type === 'PROPERTY_AGENT_FULL') return 'Agent — Full Verification';
    if (type === 'PROPERTY_BUYER_FULL') return 'Buyer — Full Verification';
    return type;
  };

  const pendingJobs = jobs.filter(j => j.status === 'INSPECTION_SCHEDULED');
  const completedJobs = jobs.filter(j => j.status === 'COMPLETED');

  return (
    <div className="admin-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h2>Property Inspection Jobs</h2>
        <button className="admin-button" onClick={loadJobs} disabled={loading}>
          {loading ? 'Loading...' : 'Refresh'}
        </button>
      </div>

      {error && (
        <div style={{ backgroundColor: '#FEE2E2', color: '#991B1B', padding: '1rem', borderRadius: '6px', marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      {successMsg && (
        <div style={{ backgroundColor: '#D1FAE5', color: '#065F46', padding: '1rem', borderRadius: '6px', marginBottom: '1rem' }}>
          ✅ {successMsg}
        </div>
      )}

      {/* Stats row */}
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem' }}>
        <div style={statCard('#FEF3C7', '#92400E')}>
          <div style={{ fontSize: '2rem', fontWeight: 700 }}>{pendingJobs.length}</div>
          <div style={{ fontSize: '0.875rem' }}>Pending Inspections</div>
        </div>
        <div style={statCard('#D1FAE5', '#065F46')}>
          <div style={{ fontSize: '2rem', fontWeight: 700 }}>{completedJobs.length}</div>
          <div style={{ fontSize: '0.875rem' }}>Completed</div>
        </div>
        <div style={statCard('#EFF6FF', '#1E40AF')}>
          <div style={{ fontSize: '2rem', fontWeight: 700 }}>
            ₦{pendingJobs.reduce((sum, j) => sum + parseFloat(j.amount_paid || '0'), 0).toLocaleString()}
          </div>
          <div style={{ fontSize: '0.875rem' }}>Pending Revenue</div>
        </div>
      </div>

      {/* Pending jobs table */}
      <h3 style={{ marginBottom: '1rem', color: '#92400E' }}>⏳ Pending Inspections ({pendingJobs.length})</h3>

      {loading ? (
        <p>Loading inspection jobs...</p>
      ) : pendingJobs.length === 0 ? (
        <div style={{ padding: '2rem', textAlign: 'center', backgroundColor: '#F9FAFB', borderRadius: '8px', color: '#6B7280' }}>
          No pending inspections. All clear! ✅
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={tableStyle}>
            <thead>
              <tr style={{ backgroundColor: '#F3F4F6' }}>
                <th style={thStyle}>Job ID</th>
                <th style={thStyle}>Type</th>
                <th style={thStyle}>Property</th>
                <th style={thStyle}>Requester</th>
                <th style={thStyle}>Amount Paid</th>
                <th style={thStyle}>Ordered</th>
                <th style={thStyle}>Action</th>
              </tr>
            </thead>
            <tbody>
              {pendingJobs.map(job => (
                <tr key={job.id} style={{ borderBottom: '1px solid #E5E7EB' }}>
                  <td style={tdStyle}>
                    <code style={{ fontSize: '0.75rem', backgroundColor: '#F3F4F6', padding: '2px 6px', borderRadius: '4px' }}>
                      {job.id.slice(0, 8)}...
                    </code>
                  </td>
                  <td style={tdStyle}>
                    <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#1B3A4B' }}>
                      {getTypeLabel(job.verification_type)}
                    </span>
                  </td>
                  <td style={tdStyle}>
                    <div style={{ fontSize: '0.875rem', fontWeight: 600 }}>{job.property_title || 'Property'}</div>
                    <div style={{ fontSize: '0.75rem', color: '#6B7280' }}>{job.property_address || job.property_id?.slice(0, 8) + '...'}</div>
                  </td>
                  <td style={tdStyle}>
                    <div style={{ fontSize: '0.875rem' }}>{job.requester_name || '—'}</div>
                    <div style={{ fontSize: '0.75rem', color: '#6B7280' }}>{job.requester_phone || '—'}</div>
                  </td>
                  <td style={tdStyle}>
                    <span style={{ fontWeight: 700, color: '#065F46' }}>{formatAmount(job.amount_paid)}</span>
                  </td>
                  <td style={tdStyle}>{formatDate(job.created_at)}</td>
                  <td style={tdStyle}>
                    <button
                      style={{ ...actionBtn, backgroundColor: '#1B3A4B' }}
                      onClick={() => { setSelectedJob(job); setNotes(''); setSuccessMsg(''); }}
                    >
                      Mark Complete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Completed jobs */}
      {completedJobs.length > 0 && (
        <>
          <h3 style={{ marginTop: '2rem', marginBottom: '1rem', color: '#065F46' }}>✅ Completed Inspections ({completedJobs.length})</h3>
          <div style={{ overflowX: 'auto' }}>
            <table style={tableStyle}>
              <thead>
                <tr style={{ backgroundColor: '#F3F4F6' }}>
                  <th style={thStyle}>Job ID</th>
                  <th style={thStyle}>Type</th>
                  <th style={thStyle}>Property</th>
                  <th style={thStyle}>Amount</th>
                  <th style={thStyle}>Completed</th>
                  <th style={thStyle}>Notes</th>
                </tr>
              </thead>
              <tbody>
                {completedJobs.map(job => (
                  <tr key={job.id} style={{ borderBottom: '1px solid #E5E7EB' }}>
                    <td style={tdStyle}><code style={{ fontSize: '0.75rem' }}>{job.id.slice(0, 8)}...</code></td>
                    <td style={tdStyle}><span style={{ fontSize: '0.8rem' }}>{getTypeLabel(job.verification_type)}</span></td>
                    <td style={tdStyle}>{job.property_title || job.property_id?.slice(0, 8) + '...'}</td>
                    <td style={tdStyle}><span style={{ fontWeight: 700 }}>{formatAmount(job.amount_paid)}</span></td>
                    <td style={tdStyle}>{job.completed_at ? formatDate(job.completed_at) : '—'}</td>
                    <td style={tdStyle}><span style={{ fontSize: '0.8rem', color: '#6B7280' }}>{job.inspection_notes || '—'}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Mark Complete Modal */}
      {selectedJob && (
        <div style={modalOverlay}>
          <div style={modalBox}>
            <h3 style={{ marginBottom: '1rem' }}>Mark Inspection Complete</h3>
            <div style={{ backgroundColor: '#F3F4F6', padding: '1rem', borderRadius: '6px', marginBottom: '1rem' }}>
              <div><strong>Job:</strong> {selectedJob.id.slice(0, 8)}...</div>
              <div><strong>Type:</strong> {getTypeLabel(selectedJob.verification_type)}</div>
              <div><strong>Property:</strong> {selectedJob.property_title || selectedJob.property_id}</div>
              <div><strong>Amount:</strong> {formatAmount(selectedJob.amount_paid)}</div>
            </div>
            <label style={{ display: 'block', fontWeight: 600, marginBottom: '0.5rem' }}>
              Inspection Notes (required)
            </label>
            <textarea
              style={{ width: '100%', minHeight: '120px', padding: '0.75rem', borderRadius: '6px', border: '1px solid #D1D5DB', fontSize: '0.875rem', resize: 'vertical', boxSizing: 'border-box' }}
              placeholder="Describe what was found during the physical inspection. Include condition of property, access confirmed, any discrepancies noted..."
              value={notes}
              onChange={e => setNotes(e.target.value)}
            />
            <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
              <button
                style={{ ...actionBtn, backgroundColor: '#065F46', flex: 1, padding: '0.75rem' }}
                onClick={handleMarkComplete}
                disabled={completing || !notes.trim()}
              >
                {completing ? 'Saving...' : '✅ Confirm Inspection Complete'}
              </button>
              <button
                style={{ ...actionBtn, backgroundColor: '#6B7280', flex: 1, padding: '0.75rem' }}
                onClick={() => { setSelectedJob(null); setNotes(''); }}
                disabled={completing}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Style helpers
const statCard = (bg: string, color: string): React.CSSProperties => ({
  flex: 1, backgroundColor: bg, color, padding: '1rem',
  borderRadius: '8px', textAlign: 'center'
});
const tableStyle: React.CSSProperties = { width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' };
const thStyle: React.CSSProperties = { padding: '0.75rem 1rem', textAlign: 'left', fontWeight: 600, fontSize: '0.8rem', color: '#374151' };
const tdStyle: React.CSSProperties = { padding: '0.75rem 1rem', verticalAlign: 'top' };
const actionBtn: React.CSSProperties = { color: '#fff', border: 'none', padding: '0.5rem 1rem', borderRadius: '6px', cursor: 'pointer', fontWeight: 600, fontSize: '0.8rem' };
const modalOverlay: React.CSSProperties = { position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 };
const modalBox: React.CSSProperties = { backgroundColor: '#fff', borderRadius: '12px', padding: '2rem', width: '100%', maxWidth: '520px', boxShadow: '0 20px 60px rgba(0,0,0,0.3)' };

import React, { useState, useEffect } from 'react';
import { DealVisibility, DealViewService } from '../../services/DealViewService';
import { AdminDealList, DealTimelineView } from './DealVisibilityComponents';
import { AdminActionController, SystemAutomationStatus } from './AdminActionController';
import { AdminActionResult } from '../../services/AdminActionService';
import './AdminDashboard.css';

export const AdminDashboard: React.FC = () => {
  const [deals, setDeals] = useState<DealVisibility[]>([]);
  const [selectedDeal, setSelectedDeal] = useState<DealVisibility | null>(null);
  const [filters, setFilters] = useState({
    type: '' as '' | 'escrow' | 'standard',
    state: '',
    hasDispute: false
  });
  const [adminUserId] = useState('admin_001'); // Mock admin ID
  const [adminPhoneNumber] = useState('+2348012345678'); // Mock admin phone

  useEffect(() => {
    loadDeals();
  }, [filters]);

  const loadDeals = async () => {
    try {
      const dealsList = await DealViewService.getAdminDealsList(filters);
      setDeals(dealsList);
    } catch (error) {
      console.error('Failed to load deals:', error);
    }
  };

  const handleActionComplete = (result: AdminActionResult) => {
    if (result.success) {
      alert(`Action completed successfully. New state: ${result.newState}`);
      // Reload deals to reflect changes
      loadDeals();
      // Reload selected deal if it was the one modified
      if (selectedDeal) {
        handleSelectDeal(selectedDeal.deal.id);
      }
    } else {
      alert(`Action failed: ${result.error}`);
    }
  };

  const handleSelectDeal = async (dealId: string) => {
    try {
      const visibility = await DealViewService.getDealVisibility(dealId);
      setSelectedDeal(visibility);
    } catch (error) {
      console.error('Failed to load deal details:', error);
    }
  };

  return (
    <div className="admin-dashboard">
      <div className="dashboard-header">
        <h1>VerifyHome Admin Dashboard</h1>
        <div className="read-only-notice">
          📖 READ-ONLY MODE - Audit & Visibility Only
        </div>
      </div>

      <div className="dashboard-content">
        {/* Filters */}
        <div className="filters-section">
          <h3>Filters</h3>
          <div className="filter-controls">
            <select 
              value={filters.type} 
              onChange={(e) => setFilters({...filters, type: e.target.value as any})}
            >
              <option value="">All Deal Types</option>
              <option value="escrow">Escrow Deals</option>
              <option value="standard">Standard Deals</option>
            </select>

            <input
              type="text"
              placeholder="Filter by state..."
              value={filters.state}
              onChange={(e) => setFilters({...filters, state: e.target.value})}
            />

            <label>
              <input
                type="checkbox"
                checked={filters.hasDispute}
                onChange={(e) => setFilters({...filters, hasDispute: e.target.checked})}
              />
              Show Disputed Only
            </label>
          </div>
        </div>

        <div className="dashboard-main">
          {/* Deal List */}
          <div className="deals-panel">
            <AdminDealList 
              deals={deals} 
              onSelectDeal={handleSelectDeal}
            />
          </div>

          {/* Deal Details */}
          {selectedDeal && (
            <div className="deal-details-panel">
              <DealTimelineView visibility={selectedDeal} />
              
              {/* Admin Action Controls */}
              <div className="admin-actions-section">
                <AdminActionController
                  dealId={selectedDeal.deal.id}
                  adminUserId={adminUserId}
                  adminPhoneNumber={adminPhoneNumber}
                  onActionComplete={handleActionComplete}
                />
              </div>
            </div>
          )}
        </div>

        {/* Summary Stats */}
        <div className="stats-section">
          <h3>Summary Statistics</h3>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-label">Total Deals</div>
              <div className="stat-value">{deals.length}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Escrow Deals</div>
              <div className="stat-value">
                {deals.filter(d => d.deal.type === 'escrow').length}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Standard Deals</div>
              <div className="stat-value">
                {deals.filter(d => d.deal.type === 'standard').length}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Disputed</div>
              <div className="stat-value">
                {deals.filter(d => d.disputeInfo?.hasDispute).length}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Expired</div>
              <div className="stat-value">
                {deals.filter(d => d.timeline.expiryCountdown?.isExpired).length}
              </div>
            </div>
          </div>
        </div>

        {/* System Automation */}
        <div className="automation-section">
          <SystemAutomationStatus />
        </div>
      </div>
    </div>
  );
};
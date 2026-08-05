import React from 'react';
import { DealVisibility, DealViewService } from '../../services/DealViewService';

interface DealTimelineProps {
  visibility: DealVisibility;
}

export const DealTimelineView: React.FC<DealTimelineProps> = ({ visibility }) => {
  const { deal, timeline, participants, disputeInfo } = visibility;
  const otpSummary = DealViewService.getOTPCheckpointSummary(timeline.otpCheckpoints);

  return (
    <div className="deal-timeline-view">
      {/* Deal Header */}
      <div className="deal-header">
        <h3>Deal #{deal.id}</h3>
        <div className="deal-type-badge">
          {deal.type.toUpperCase()}
        </div>
        <div className="current-state">
          {timeline.currentState}
        </div>
      </div>

      {/* Participants */}
      <div className="participants-section">
        <h4>Participants</h4>
        <div className="participant">
          <strong>Buyer:</strong> {participants.buyer.phoneNumber}
        </div>
        <div className="participant">
          <strong>Seller:</strong> {participants.seller.phoneNumber}
        </div>
        {participants.agent && (
          <div className="participant">
            <strong>Agent:</strong> {participants.agent.phoneNumber}
          </div>
        )}
      </div>

      {/* Expiry Countdown */}
      {timeline.expiryCountdown && (
        <div className="expiry-section">
          <h4>Expiry Status</h4>
          <div className={`expiry-status ${timeline.expiryCountdown.isExpired ? 'expired' : 'active'}`}>
            {timeline.expiryCountdown.isExpired 
              ? 'EXPIRED' 
              : `${timeline.expiryCountdown.hoursRemaining} hours remaining`
            }
          </div>
          <div className="expiry-date">
            Expires: {timeline.expiryCountdown.expiresAt.toLocaleString()}
          </div>
        </div>
      )}

      {/* Dispute Info */}
      {disputeInfo?.hasDispute && (
        <div className="dispute-section">
          <h4>Dispute Information</h4>
          <div className="dispute-flag">⚠️ DISPUTED</div>
          {disputeInfo.reason && (
            <div className="dispute-reason">Reason: {disputeInfo.reason}</div>
          )}
          {disputeInfo.flaggedAt && (
            <div className="dispute-date">
              Flagged: {disputeInfo.flaggedAt.toLocaleString()}
            </div>
          )}
        </div>
      )}

      {/* OTP Checkpoints */}
      <div className="otp-checkpoints-section">
        <h4>OTP Verifications</h4>
        {Object.entries(otpSummary).map(([action, checkpoint]) => (
          <div key={action} className="otp-checkpoint">
            <div className="checkpoint-action">{action}</div>
            <div className="checkpoint-details">
              <span className="user-role">{checkpoint.userRole}</span>
              <span className="phone-number">{checkpoint.phoneNumber}</span>
              <span className="verified-at">{checkpoint.verifiedAt.toLocaleString()}</span>
            </div>
          </div>
        ))}
      </div>

      {/* State Transitions Timeline */}
      <div className="transitions-section">
        <h4>State Transitions</h4>
        <div className="timeline">
          {timeline.transitions.map((transition, index) => (
            <div key={index} className="transition-item">
              <div className="transition-timestamp">
                {transition.transitionedAt.toLocaleString()}
              </div>
              <div className="transition-states">
                <span className="from-state">{transition.fromState}</span>
                <span className="arrow">→</span>
                <span className="to-state">{transition.toState}</span>
              </div>
              {transition.triggeredBy && (
                <div className="triggered-by">
                  by {transition.triggeredBy} ({transition.userRole})
                </div>
              )}
              {transition.metadata && (
                <div className="transition-metadata">
                  {JSON.stringify(transition.metadata, null, 2)}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

interface AdminDealListProps {
  deals: DealVisibility[];
  onSelectDeal: (dealId: string) => void;
}

export const AdminDealList: React.FC<AdminDealListProps> = ({ deals, onSelectDeal }) => {
  return (
    <div className="admin-deal-list">
      <h2>Deal Management (Read-Only)</h2>
      <div className="deals-grid">
        {deals.map((visibility) => {
          const { deal, disputeInfo, timeline } = visibility;
          return (
            <div 
              key={deal.id} 
              className={`deal-card ${disputeInfo?.hasDispute ? 'disputed' : ''}`}
              onClick={() => onSelectDeal(deal.id)}
            >
              <div className="deal-id">#{deal.id}</div>
              <div className="deal-type">{deal.type.toUpperCase()}</div>
              <div className="deal-state">{timeline.currentState}</div>
              <div className="deal-amount">₦{deal.amount.toLocaleString()}</div>
              {disputeInfo?.hasDispute && (
                <div className="dispute-flag">⚠️ DISPUTED</div>
              )}
              {timeline.expiryCountdown?.isExpired && (
                <div className="expired-flag">⏰ EXPIRED</div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
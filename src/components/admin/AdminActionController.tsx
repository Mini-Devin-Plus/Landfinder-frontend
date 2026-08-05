import React, { useState } from 'react';
import { AdminActionService, AdminActionRequest, AdminActionResult } from '../../services/AdminActionService';
import { SystemAutomationService } from '../../services/SystemAutomationService';
import { OTPService } from '../../services/OTPService';

interface AdminActionControllerProps {
  dealId: string;
  adminUserId: string;
  adminPhoneNumber: string;
  onActionComplete: (result: AdminActionResult) => void;
}

export const AdminActionController: React.FC<AdminActionControllerProps> = ({
  dealId,
  adminUserId,
  adminPhoneNumber,
  onActionComplete
}) => {
  const [otpSessionId, setOtpSessionId] = useState<string>('');
  const [otp, setOtp] = useState('');
  const [reason, setReason] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [otpSent, setOtpSent] = useState(false);

  // Send OTP for admin action
  const sendOTP = async () => {
    setIsProcessing(true);
    try {
      const result = await OTPService.sendOTP(
        adminPhoneNumber,
        'admin_action',
        undefined, // IP address would be captured in real implementation
        navigator.userAgent
      );

      if (result.success && result.sessionId) {
        setOtpSessionId(result.sessionId);
        setOtpSent(true);
      } else {
        alert(result.error || 'Failed to send OTP');
      }
    } catch (error) {
      alert('Failed to send OTP');
    } finally {
      setIsProcessing(false);
    }
  };

  // Execute admin action with OTP verification
  const executeAction = async (action: 'approve' | 'reject' | 'escalate') => {
    if (!otpSessionId || !otp) {
      alert('Please verify OTP first');
      return;
    }

    setIsProcessing(true);
    try {
      const request: AdminActionRequest = {
        dealId,
        action,
        adminUserId,
        adminPhoneNumber,
        otpSessionId,
        otp,
        reason: reason || undefined
      };

      let result: AdminActionResult;
      
      switch (action) {
        case 'approve':
          result = await AdminActionService.approveDeal(request);
          break;
        case 'reject':
          result = await AdminActionService.rejectDeal(request);
          break;
        case 'escalate':
          result = await AdminActionService.escalateDeal(request);
          break;
        default:
          throw new Error('Invalid action');
      }

      onActionComplete(result);

      if (result.success) {
        // Reset form
        setOtp('');
        setReason('');
        setOtpSent(false);
        setOtpSessionId('');
      }
    } catch (error) {
      alert('Action failed: ' + (error instanceof Error ? error.message : 'Unknown error'));
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="admin-action-controller">
      <h4>Admin Actions (OTP Required)</h4>
      
      {/* OTP Section */}
      <div className="otp-section">
        {!otpSent ? (
          <button 
            onClick={sendOTP} 
            disabled={isProcessing}
            className="send-otp-btn"
          >
            {isProcessing ? 'Sending...' : 'Send OTP to Verify Admin Action'}
          </button>
        ) : (
          <div className="otp-input-section">
            <input
              type="text"
              placeholder="Enter 6-digit OTP"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              maxLength={6}
              className="otp-input"
            />
            <button onClick={sendOTP} className="resend-otp-btn">
              Resend OTP
            </button>
          </div>
        )}
      </div>

      {/* Reason Input */}
      <div className="reason-section">
        <textarea
          placeholder="Reason for action (optional)"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="reason-input"
          rows={3}
        />
      </div>

      {/* Action Buttons */}
      <div className="action-buttons">
        <button
          onClick={() => executeAction('approve')}
          disabled={!otpSent || !otp || isProcessing}
          className="approve-btn"
        >
          ✅ Approve Deal
        </button>
        
        <button
          onClick={() => executeAction('reject')}
          disabled={!otpSent || !otp || isProcessing}
          className="reject-btn"
        >
          ❌ Reject Deal
        </button>
        
        <button
          onClick={() => executeAction('escalate')}
          disabled={!otpSent || !otp || isProcessing}
          className="escalate-btn"
        >
          ⚠️ Escalate to Dispute
        </button>
      </div>

      {isProcessing && (
        <div className="processing-indicator">
          Processing action...
        </div>
      )}
    </div>
  );
};

// System automation status component
export const SystemAutomationStatus: React.FC = () => {
  const [lastCheck, setLastCheck] = useState<Date | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [results, setResults] = useState<any[]>([]);

  const runExpiryCheck = async () => {
    setIsRunning(true);
    try {
      const expiryResults = await SystemAutomationService.processExpiredDeals();
      setResults(expiryResults);
      setLastCheck(new Date());
    } catch (error) {
      console.error('Expiry check failed:', error);
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="system-automation-status">
      <h4>System Automation</h4>
      
      <div className="automation-controls">
        <button 
          onClick={runExpiryCheck}
          disabled={isRunning}
          className="run-check-btn"
        >
          {isRunning ? 'Checking...' : 'Run Expiry Check'}
        </button>
        
        {lastCheck && (
          <div className="last-check">
            Last check: {lastCheck.toLocaleString()}
          </div>
        )}
      </div>

      {results.length > 0 && (
        <div className="automation-results">
          <h5>Recent Results:</h5>
          {results.map((result, index) => (
            <div key={index} className="result-item">
              <span className="deal-id">Deal #{result.dealId}</span>
              {result.wasExpired && (
                <>
                  <span className="expired-badge">EXPIRED</span>
                  {result.newState && (
                    <span className="new-state">→ {result.newState}</span>
                  )}
                  {result.sellerDefaulted && (
                    <span className="defaulted-badge">SELLER DEFAULTED</span>
                  )}
                  {result.refundEligible && (
                    <span className="refund-badge">REFUND ELIGIBLE</span>
                  )}
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
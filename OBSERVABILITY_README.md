# VerifyHome Observability System

## Overview
The observability system provides read-only visibility into system behavior, performance, and potential issues without affecting business logic or user experience.

## Architecture

### Core Components
1. **EventLogger** - Central event logging system
2. **MetricsServices** - Aggregation and analytics services  
3. **EarlyWarningService** - Threshold monitoring (no automation)
4. **AdminObservabilityDashboard** - Read-only admin interface

## Event Taxonomy

### Auth Events
- `otp_sent` - OTP dispatched to user (no phone/OTP value logged)
- `otp_verified` - Successful OTP verification
- `otp_failed` - Failed OTP verification attempt
- `login_attempt` - User login initiated
- `login_success` - Successful authentication
- `login_failed` - Failed authentication

### Deal Events  
- `deal_created` - New deal initiated (dealType: escrow/standard)
- `deal_state_change` - Deal status transition
- `deal_completed` - Deal successfully completed
- `deal_cancelled` - Deal cancelled by user/system
- `deal_expired` - Deal expired without completion

### Call Events
- `call_started` - Call session initiated (callType logged)
- `call_joined` - Participant joined call
- `call_left` - Participant left call  
- `call_ended` - Call completed normally (duration logged)
- `call_dropped` - Call terminated unexpectedly
- `call_flagged` - Call reported for abuse

### Chat Events
- `chat_created` - New chat room created
- `message_sent` - Message sent (count only, no content)
- `chat_flagged` - Chat reported for abuse

### Payment Events
- `payment_initiated` - Payment process started
- `payment_success` - Payment completed successfully
- `payment_failed` - Payment failed (provider logged)
- `payment_fallback` - Fallback provider used

### Fraud Events
- `risk_score_updated` - User risk score changed (level: low/medium/high)
- `fraud_rule_triggered` - Fraud detection rule activated
- `user_flagged` - User flagged for suspicious activity

### System Events
- `threshold_exceeded` - Warning threshold breached
- `feature_toggled` - Feature flag changed
- `admin_action` - Admin performed action (from existing audit)

## Privacy & Security

### What IS Logged
- Event types and categories
- Timestamps and durations
- Success/failure states
- Masked user identifiers (first4***last4)
- System metadata (IP masked, no device fingerprints)
- Aggregate counts and rates

### What is NOT Logged
- Phone numbers, email addresses
- OTP codes or passwords
- Payment references or amounts
- Message content or call audio
- Personal identifiable information
- Raw user data

### Data Retention
- Events: 30 days rolling window
- Metrics: Aggregated only, no raw data stored
- Warnings: 1000 most recent entries
- Memory limit: 10,000 events maximum

## Metrics & Thresholds

### Authentication Metrics
- OTP success rate (warning: <70%, critical: <50%)
- Login success rate
- Failed attempt patterns

### Call Metrics  
- Drop rate (warning: >20%)
- Average duration
- Abuse reports (warning: >10/day)

### Payment Metrics
- Transaction success rate (critical: <60%)
- Provider health comparison
- Fallback usage frequency

### Fraud Metrics
- Risk score distribution
- Rule trigger frequency
- Flagged user counts (warning: >15 high-risk)

## Early Warning System

### Warning Categories
- **Info**: Normal operational events
- **Warning**: Attention needed, no immediate action required
- **Error**: System issues affecting functionality  
- **Critical**: Immediate attention required

### Threshold Monitoring
All thresholds are **READ-ONLY** and **NON-AUTOMATED**:
- System monitors but never auto-blocks
- Warnings logged and displayed only
- Human review and decision required
- No automatic user suspension or feature disabling

## Admin Dashboard Features

### System Health Score (0-100)
- Calculated from active warnings
- Visual status indicator (healthy/warning/critical)
- Real-time threshold monitoring

### Metrics Cards
- Authentication performance (24h)
- Call quality and abuse metrics
- Payment provider health
- Fraud risk distribution

### Active Warnings Panel
- Current threshold breaches
- Warning descriptions and values
- Historical warning trends

## Performance Considerations

### Memory Management
- Circular buffer for events (10K max)
- Automatic cleanup of old data
- Memory usage monitoring

### Async Operations
- Non-blocking event logging
- Fail-safe error handling
- No UI performance impact

### Feature Flags
- Entire system can be disabled
- Individual metric collection toggles
- Production-safe defaults

## Post-Launch Monitoring Checklist

### Daily Checks
- [ ] System health score >80
- [ ] No critical warnings active
- [ ] OTP success rate >80%
- [ ] Payment success rate >90%
- [ ] Call drop rate <15%

### Weekly Reviews
- [ ] Fraud pattern analysis
- [ ] Provider performance comparison
- [ ] Warning threshold effectiveness
- [ ] Memory usage trends

### Monthly Analysis
- [ ] Event taxonomy completeness
- [ ] Threshold adjustment needs
- [ ] Performance impact assessment
- [ ] Privacy compliance audit

## Integration Points

### Existing Services
- Reuses AdminAuditService for admin actions
- Integrates with FeatureFlagService for toggles
- Connects to existing auth/payment flows

### New Touchpoints
- Event logging calls added to key service methods
- Metrics collection in background processes
- Dashboard accessible via admin portal

## Development Guidelines

### Adding New Events
1. Define event type and category
2. Ensure no PII in metadata
3. Add to appropriate MetricsService
4. Update documentation

### Modifying Thresholds
1. Update EarlyWarningService constants
2. Test warning triggers
3. Document threshold rationale
4. Monitor false positive rates

### Dashboard Changes
1. Keep read-only principle
2. No action buttons or state mutation
3. Maintain performance standards
4. Test with mock data

## Security Notes

- All user identifiers are masked
- No sensitive data in event metadata
- Admin-only dashboard access
- Audit trail for all observability access
- Fail-safe error handling prevents data leaks
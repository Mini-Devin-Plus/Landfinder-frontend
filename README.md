# VerifyHome - Refactored Architecture

## Project Structure

```
VerifyHome/
├── app/                    # Main App (Mobile + Web) - Expo
│   ├── components/         # User-facing components
│   ├── screens/           # User screens (no admin)
│   ├── navigation/        # User navigation (no AdminNavigator)
│   ├── context/           # React contexts
│   ├── theme/             # Styling and themes
│   ├── utils/             # App-specific utilities
│   ├── App.tsx            # Main app entry point
│   ├── package.json       # Expo dependencies
│   └── ...                # Expo config files
│
├── admin-web/             # Admin Portal (Web-Only)
│   ├── src/
│   │   ├── components/    # Admin-specific components
│   │   ├── screens/       # Admin screens
│   │   ├── App.tsx        # Admin portal entry point
│   │   └── index.tsx      # Web entry point
│   ├── public/            # Web assets
│   ├── package.json       # React web dependencies
│   └── tsconfig.json      # TypeScript config
│
├── shared/                # Shared Code
│   ├── services/          # Business logic services
│   ├── types/             # TypeScript type definitions
│   └── utils/             # Shared utilities
│
├── docs/                  # Documentation
└── README.md              # This file
```

## Architecture Overview

### 🏗️ **Separation of Concerns**

1. **Main App (`app/`)** - Mobile + Web user experience
   - Expo-based for cross-platform compatibility
   - User authentication, property browsing, deals, calls, chat
   - Beta user access control
   - **NO admin features or screens**

2. **Admin Portal (`admin-web/`)** - Web-only admin interface
   - React web app for admin management
   - Role-based access (ADMIN/SENIOR_ADMIN/SUPER_ADMIN)
   - System monitoring, user management, feature controls
   - **Never runs on mobile devices**

3. **Shared Services (`shared/`)** - Common business logic
   - Authentication, feature flags, observability
   - Beta user management, audit logging
   - Reusable across both apps

## 🚀 Running the Applications

### Main App (Mobile + Web)

```bash
# Navigate to main app
cd app

# Install dependencies
npm install

# Start Expo development server
npm start

# Or run specific platforms
npm run android    # Android
npm run ios        # iOS  
npm run web        # Web
```

**Access:** http://localhost:19006 (web) or Expo Go app (mobile)

### Admin Portal (Web-Only)

```bash
# Navigate to admin portal
cd admin-web

# Install dependencies
npm install

# Start React development server
npm start
```

**Access:** http://localhost:3000

**Demo Credentials:**
- Email: `superadmin@verifyhome.com` | Password: `admin123`
- Email: `senioradmin@verifyhome.com` | Password: `admin123`
- Email: `admin@verifyhome.com` | Password: `admin123`

## 🔐 Security & Access Control

### Main App Security
- **Beta Access Control:** Only invited beta users can access the app
- **No Admin Features:** Admin screens/navigation completely removed
- **Role Isolation:** Admin users directed to use separate admin portal

### Admin Portal Security
- **Web-Only:** Cannot run on mobile devices
- **Role-Based Access:** ADMIN/SENIOR_ADMIN/SUPER_ADMIN hierarchy
- **OTP Protection:** Sensitive actions require OTP verification
- **Complete Audit Trail:** All admin actions logged

### Shared Services Security
- **Consistent Behavior:** Same business logic across both apps
- **Feature Flag Control:** Centralized feature management
- **Privacy Compliance:** No PII exposure in logs

## 📱 Platform Support

| Feature | Main App | Admin Portal |
|---------|----------|--------------|
| iOS | ✅ | ❌ |
| Android | ✅ | ❌ |
| Web | ✅ | ✅ |
| Mobile Admin | ❌ | ❌ |

## 🛠️ Development Workflow

### Adding New Features

1. **User Features:** Add to `app/` directory
2. **Admin Features:** Add to `admin-web/src/` directory  
3. **Shared Logic:** Add to `shared/services/`

### Service Integration

```typescript
// In main app
import { AuthService } from '../shared/services/AuthService';

// In admin portal
import { AdminSecurityService } from '../shared/services/AdminSecurityService';
```

### Testing

```bash
# Test main app
cd app && npm test

# Test admin portal
cd admin-web && npm test

# Test shared services
cd shared && npm test
```

## 🔧 Configuration

### Environment Variables

Create `.env` files in each directory:

**app/.env**
```
EXPO_PUBLIC_API_URL=https://api.verifyhome.com
EXPO_PUBLIC_ENVIRONMENT=development
```

**admin-web/.env**
```
REACT_APP_API_URL=https://api.verifyhome.com
REACT_APP_ENVIRONMENT=development
```

### Feature Flags

Controlled via `shared/services/FeatureFlagService.ts`:

```typescript
// MVP-safe defaults
const MVP_FEATURE_FLAGS = {
  // Core features enabled
  escrowDeals: true,
  standardDeals: true,
  chat: true,
  audioCalls: true,
  videoCalls: true,
  
  // Optional features disabled
  screenSharing: false,
  callRecording: false,
  // ...
};
```

## 📊 Admin Portal Features

### Dashboard
- System health monitoring
- Beta program metrics
- Real-time warnings and alerts

### User Management (ADMIN+)
- View and search users
- Suspend/activate accounts (OTP required)
- Monitor fraud risk scores

### Beta Management (SENIOR_ADMIN+)
- Invite beta users
- Manage alpha/beta cohorts
- Collect feedback and analytics

### Feature Control (SUPER_ADMIN)
- Toggle feature flags (OTP required)
- Emergency kill switches
- Global system shutdown

### Observability (ADMIN+)
- Authentication metrics
- Call quality monitoring
- Payment provider health
- Early warning system

## 🚨 Emergency Procedures

### Kill Switches (SUPER_ADMIN only)
```bash
# Access admin portal
cd admin-web && npm start

# Navigate to Feature Control
# Use OTP-protected kill switches:
# - Global Emergency (disables all features)
# - Calls Kill Switch
# - Chat Kill Switch  
# - Deal Creation Kill Switch
```

### System Monitoring
- **Health Score:** 0-100 system health indicator
- **Active Warnings:** Real-time threshold monitoring
- **Audit Logs:** Complete admin action history

## 🔄 Migration from Old Structure

The refactor maintains all existing functionality while improving security:

### What Changed
- ✅ Admin features isolated to web-only portal
- ✅ Main app cleaned of admin code
- ✅ Shared services for consistency
- ✅ Enhanced security and role isolation

### What Stayed the Same
- ✅ All user features and flows
- ✅ Beta access control
- ✅ Feature flag system
- ✅ Observability and monitoring
- ✅ OTP security and audit logging

## 📚 Additional Documentation

- `MVP_LAUNCH_CHECKLIST.md` - Launch validation procedures
- `OBSERVABILITY_README.md` - System monitoring guide
- `shared/services/` - Individual service documentation

## 🤝 Contributing

1. **Main App Changes:** Work in `app/` directory
2. **Admin Features:** Work in `admin-web/src/` directory
3. **Shared Logic:** Work in `shared/` directory
4. **Testing:** Ensure both apps work independently
5. **Security:** Verify admin isolation is maintained

## 📞 Support

- **Main App Issues:** Mobile/web user experience
- **Admin Portal Issues:** Web-only admin functionality
- **Service Issues:** Shared business logic problems

---

**Security Note:** The admin portal must never be accessible on mobile devices. Admin users should use the web portal exclusively for system management.
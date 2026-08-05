# VerifyHome — Build Document

**Version:** 1.0  
**Date:** July 2026  
**Author:** AltarCloud  
**Status:** MVP — Beta Phase

---

## 1. Project Overview

VerifyHome is a trust-first real estate marketplace built for the Nigerian market, initially targeting Lagos. The platform solves a deeply rooted problem: Nigeria's property market is plagued by fake listings, unverified agents, and payment fraud that costs buyers and tenants millions of naira every year.

VerifyHome fixes this by:
- Verifying every agent before they can list properties
- Holding payments in escrow until both parties confirm a deal
- Keeping all communication (calls, chat) inside the app for a full audit trail
- Giving tenants a "RentNow" installment option so they don't need to pay a full year upfront

The platform launches as a closed beta (invite-only) with a separate web-only admin control plane for system management.

---

## 2. Current Tech Stack

### Main App (`app/`)
| Layer | Technology |
|---|---|
| Framework | React Native 0.74.5 + Expo SDK 51 |
| Language | TypeScript 5.3 |
| Navigation | React Navigation — Stack + Bottom Tabs |
| Storage (mobile) | AsyncStorage (`@react-native-async-storage/async-storage`) |
| Storage (web) | `localStorage` via platform-specific abstraction |
| Web support | React Native Web 0.19.10 |
| Bundler | Metro with `babel-plugin-module-resolver` |
| Icons | `@expo/vector-icons` |
| Crypto | `expo-crypto` |

### Admin Portal (`admin-web/`)
| Layer | Technology |
|---|---|
| Framework | React 18 (web-only, no React Native) |
| Language | TypeScript 4.9 |
| Routing | React Router DOM v6 |
| Build tool | Create React App + CRACO (webpack alias overrides) |

### Shared Layer (`shared/`)
| Layer | Technology |
|---|---|
| Language | Pure TypeScript — zero framework dependencies |
| Services | ~42 service files covering all business logic |
| Types | 5 type definition files (database, admin, call, chat, callEnhancements) |

### Database
| Layer | Technology |
|---|---|
| Database | PostgreSQL (schema in `database/schema.sql`) |
| Current state | All services run on in-memory mock data — no live DB connection yet |
| ORM | Not yet implemented |

### Backend
| Layer | Technology |
|---|---|
| Server | Not yet built — all logic is mocked client-side |
| API | Not yet implemented |

### Repositories
| Repo | URL |
|---|---|
| Frontend | https://github.com/Mini-Devin-Plus/Verifyhome-fronend.git |
| Backend | https://github.com/Mini-Devin-Plus/Verifyhome-backend.git |

---

## 3. Full Project Idea

### The Problem
Nigeria's property rental and sales market has no trust layer. Agents list fake properties, collect deposits, and disappear. Buyers wire money with no protection. Tenants pay a full year of rent upfront with no recourse if the landlord defaults. There is no central verification system, no escrow, and no accountability.

### The Solution
VerifyHome is a verified, escrow-protected property marketplace where:
- Every agent is verified before listing
- Every payment is held in escrow until both parties confirm
- All communication happens inside the app (auditable)
- Disputes have a full evidence trail (chat logs, call records, deal history)

### Core Features

**Property Marketplace**
- Tenants and buyers browse verified property listings
- Properties are marked Pending / Verified / Rejected
- Agents can create listings only after verification

**Agent Trust System**
- Agents are tiered: Bronze → Silver → Gold
- Trust level is based on track record, ratings, and years active
- Buyers can see agent history before engaging

**Escrow Deal System**
- Standard deals: direct buyer-seller agreement
- Escrow deals: funds held by platform until both parties confirm
- Deal state machine: INITIATED → PENDING_PAYMENT → FUNDED → CONFIRMED → COMPLETED
- Admin approval required for disputed or flagged deals

**RentNow (Installment Rent)**
- Tenants can pay rent in monthly installments instead of a full year upfront
- Eligibility check before enrollment
- Installment plans defined per property

**In-App Communication**
- Audio and video calls between buyers/tenants and agents — no external apps
- In-app chat with full message history
- Group chat support
- All communication is logged for dispute resolution

**OTP Authentication**
- Phone number only — no passwords
- OTP sent via SMS for login and signup
- OTP also required for sensitive actions (escrow confirmation, admin operations)

**Beta Access Control**
- Closed beta launch — invite-only
- Alpha cohort: max 50 users
- Beta cohort: max 100 users
- Non-invited users cannot access any features

**User Roles**
- Tenant — can browse, rent, use RentNow
- Buyer — can browse, make offers, use escrow
- Seller — can list properties for sale
- Landlord — can list properties for rent
- Agent — can list on behalf of others, verified tier system

### Admin Portal (Web-Only)

The admin portal is completely isolated from the main app — it is a separate React web application that never runs on mobile.

**Role Hierarchy**
- ADMIN — view users, monitor system, basic management
- SENIOR_ADMIN — invite beta users, manage cohorts, suspend accounts (OTP required)
- SUPER_ADMIN — toggle feature flags, activate kill switches (OTP required)

**Dashboard**
- System health score (0–100)
- Real-time warnings and threshold alerts
- Beta program metrics

**User Management (ADMIN+)**
- Search and view all users
- Suspend or activate accounts (OTP-protected)
- Monitor fraud risk scores per user

**Beta Management (SENIOR_ADMIN+)**
- Invite users to alpha or beta cohort
- Track cohort capacity and usage
- Collect and review beta feedback

**Feature Control (SUPER_ADMIN)**
- Toggle individual feature flags
- Emergency kill switches:
  - Global Emergency — disables everything
  - Calls Kill Switch — disables audio/video
  - Chat Kill Switch — disables messaging
  - Deal Creation Kill Switch — stops new deals

**Observability (ADMIN+)**
- Authentication metrics (OTP success/failure rates)
- Call quality monitoring
- Payment provider health
- Early warning system with configurable thresholds
- Full audit log of every admin action

---

## 4. Recommended Stack (Fast & Easy to Build)

This is the stack I would recommend if building VerifyHome from scratch today, optimised for speed of development, ease of maintenance, and Nigerian market constraints (low-bandwidth, Android-first).

### Frontend — Keep Expo, Upgrade the Tooling

| Layer | Recommendation | Why |
|---|---|---|
| Framework | Expo SDK 51+ with Expo Router | File-based routing is faster to build than manual React Navigation setup |
| Language | TypeScript 5.x | Keep — already in use, non-negotiable for a project this size |
| State management | Zustand | Simpler than Redux, lighter than Context for complex state |
| Data fetching | TanStack Query (React Query) | Handles caching, loading states, and background sync automatically |
| UI components | NativeWind (Tailwind for React Native) | Write styles once, works on iOS/Android/Web, much faster than StyleSheet |
| Forms | React Hook Form + Zod | Fast, type-safe form validation |

### Backend — Build a Real One

| Layer | Recommendation | Why |
|---|---|---|
| Runtime | Node.js with Fastify | Faster than Express, built-in TypeScript support, great for APIs |
| Language | TypeScript | Shared types between frontend and backend — no duplication |
| ORM | Prisma | Auto-generates TypeScript types from your PostgreSQL schema, migrations built-in |
| Database | PostgreSQL (already designed) | Keep — schema is already written |
| Authentication | Custom OTP via Termii or Africa's Talking | Both have Nigerian SMS coverage, cheap, reliable |
| File storage | Cloudinary | Property images, easy upload SDK |
| Real-time | Socket.io | Chat and call signalling |
| Video/Audio calls | Daily.co or 100ms | Both have React Native SDKs, pay-as-you-go pricing |

### Admin Portal — Simplify

| Layer | Recommendation | Why |
|---|---|---|
| Framework | Next.js (App Router) | Replaces CRA + CRACO, faster builds, better DX |
| UI | shadcn/ui + Tailwind CSS | Pre-built admin components, no design work needed |
| Auth | Same OTP backend as main app | Consistent security model |

### Infrastructure (MVP-Appropriate)

| Layer | Recommendation | Why |
|---|---|---|
| Hosting (API) | Railway or Render | One-click Node.js deploy, free tier available, no DevOps needed |
| Database hosting | Supabase (managed PostgreSQL) | Free tier, built-in dashboard, easy backups |
| Mobile distribution | Expo EAS Build | Build iOS/Android without a Mac, OTA updates |
| Payments (escrow) | Paystack | Nigerian-first, has escrow/split payment APIs, well-documented |
| SMS OTP | Termii | Nigerian provider, cheaper than Twilio, has a good API |

### Full Recommended Stack Summary

```
Frontend (Mobile + Web)
  └── Expo SDK 51 + Expo Router
  └── TypeScript 5.x
  └── NativeWind (Tailwind)
  └── Zustand (state)
  └── TanStack Query (data fetching)
  └── React Hook Form + Zod (forms)

Backend (API)
  └── Node.js + Fastify
  └── TypeScript
  └── Prisma ORM
  └── PostgreSQL (Supabase)
  └── Socket.io (real-time)
  └── Termii (SMS OTP)
  └── Paystack (escrow payments)
  └── Cloudinary (images)
  └── Daily.co (video/audio calls)

Admin Portal
  └── Next.js (App Router)
  └── shadcn/ui + Tailwind CSS
  └── Same backend API

Infrastructure
  └── Railway (API hosting)
  └── Supabase (database)
  └── Expo EAS (mobile builds)
  └── Cloudinary (media)
```

### Why This Stack Beats the Current One

| Problem Today | Fix with Recommended Stack |
|---|---|
| No real backend — everything is mocked | Fastify + Prisma gives you a real API in days |
| Metro bundler struggles with monorepo shared imports | Expo Router handles this natively |
| CRA + CRACO is deprecated and slow | Next.js is actively maintained and faster |
| No OTP provider wired up | Termii has a 10-minute integration |
| No payment processing | Paystack escrow API maps directly to your DealService |
| StyleSheet-based styling is verbose | NativeWind cuts styling time by 60% |
| No database connection | Supabase + Prisma gets you connected in under an hour |

---

## 5. Repository Structure

```
Verifyhome-fronend (GitHub)
├── app/                  # Expo mobile + web app
├── admin-web/            # React admin portal
├── shared/               # Shared TypeScript services and types
├── src/                  # Legacy source (pre-refactor)
├── assets/               # App icons and images
└── docs/                 # Documentation

Verifyhome-backend (GitHub)
├── database/             # PostgreSQL schema
├── services/             # Business logic services (TypeScript)
└── types/                # Shared type definitions
```

---

## 6. Running the Project

### Main App
```bash
cd app
npm install
npx expo start --clear
```
- Web: http://localhost:8081
- Mobile: scan QR with Expo Go

### Admin Portal
```bash
cd admin-web
npm install
npm start
```
- Web: http://localhost:3000
- Demo login: `superadmin@verifyhome.com` / `admin123`

### Environment Variables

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

---

## 7. MVP Launch Phases

### Phase 1 — Alpha (Current)
- 5–10 invited users
- All features mocked in-memory
- Validate core flows: signup, property browse, deal creation, chat

### Phase 2 — Beta
- 50–100 invited users
- Real backend wired up (Fastify + Supabase)
- Real OTP via Termii
- Real payments via Paystack
- Monitoring via admin portal

### Phase 3 — Production
- Open registration
- Full escrow payment flow live
- Video/audio calls via Daily.co
- App Store + Play Store submission via Expo EAS

---

## 8. Security Model

| Layer | Mechanism |
|---|---|
| Authentication | Phone OTP only — no passwords |
| Session management | 24-hour session tokens stored in AsyncStorage / localStorage |
| Admin access | Role-based (ADMIN / SENIOR_ADMIN / SUPER_ADMIN) |
| Sensitive admin actions | OTP re-verification required |
| Audit trail | Every admin action logged with OTP session ID |
| Privacy | No PII in logs — phone numbers and emails masked |
| Emergency controls | Kill switches for calls, chat, deals, global shutdown |
| Beta access | Invite-only whitelist, capacity-limited cohorts |

---

## 9. Key Business Logic Services

| Service | Purpose |
|---|---|
| AuthService | OTP login/signup, session management |
| OTPService | OTP generation, verification, rate limiting |
| PropertyService | Listing CRUD, verification status |
| DealService | Deal creation, state transitions |
| DealStateMachine | Enforces valid deal state transitions |
| EscrowService | Escrow funding, release, refund |
| PaymentService | Payment processing abstraction |
| RentNowService | Installment rent plan management |
| CallService | Call scheduling and management |
| ChatService | Message sending and history |
| BetaUserService | Cohort management, invite system |
| FeatureFlagService | Feature toggle control |
| FraudDetectionService | Risk scoring per user |
| ObservabilityService | System health metrics |
| EarlyWarningService | Threshold monitoring and alerts |
| AdminAuditService | Admin action logging |
| AdminSecurityService | Role validation, OTP enforcement |

---

*This document reflects the state of the project as of the initial GitHub commit. Update this document with each major milestone.*

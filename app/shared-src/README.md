# SHARED BUSINESS LOGIC

⚠️ **CRITICAL ARCHITECTURE RULE** ⚠️

This directory is the ONLY allowed location for shared business logic.

NO service logic should exist anywhere else in the codebase.

## Structure
- `/services` - Business logic services (platform-safe)
- `/types` - TypeScript type definitions
- `/utils` - Shared utility functions

## Rules
❌ No admin imports inside /app
❌ No mobile-only APIs inside /shared  
❌ No duplicate service logic anywhere
✅ All shared code must be platform-safe (Expo + Web compatible)
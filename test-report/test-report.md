# Test Suite Report

## Summary (Full Run Against MongoDB Atlas)

- **Backend Test Suite:** `29 passed` across `5 test files` (`0 failed`, `0 skipped`)
  - Unit suites (`4 files`, `27 tests`): `authService.test.ts`, `authMiddleware.test.ts`, `eventService.test.ts`, `bookingService.test.ts`
  - Integration suite (`1 file`, `2 tests` against MongoDB Atlas `event_booking_test`): `api.integration.test.ts`
- **Frontend Component Tests:** `3 passed` across `1 test file` (`src/test/EventCard.test.tsx`)

## Backend V8 Coverage Report

| Area | % Stmts | % Branch | % Funcs | % Lines |
| --- | --- | --- | --- | --- |
| **All Backend Files** | **82.16%** | **72.98%** | **85.71%** | **82.16%** |
| `src/app.ts` | 96.66% | 100% | 100% | 96.66% |
| `src/config/` | 84.61% | 18.18% | 100% | 84.61% |
| `src/controllers/` | 67.50% | 73.07% | 82.35% | 67.50% |
| `src/errors/AppError.ts` | 100% | 100% | 100% | 100% |
| `src/middleware/` | 49.45% | 71.42% | 100% | 49.45% |
| `src/models/` | 100% | 100% | 0% | 100% |
| `src/repositories/` | 82.97% | 72.72% | 76.19% | 82.97% |
| `src/routes/` | 100% | 100% | 100% | 100% |
| `src/services/` | 82.75% | 76.00% | 94.44% | 82.75% |
| `src/validators/` | 100% | 100% | 0% | 100% |

## Verification Commands

```bash
# Backend
cd backend
npm run typecheck
npm run test:coverage

# Frontend
cd frontend
npm run typecheck
npm test
npm run build
```

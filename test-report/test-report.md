# Test Suite Report

## Summary (Observed Local Run)

- **Backend Unit Tests:** `27 passed` (`4 test files` passed: `authService.test.ts`, `authMiddleware.test.ts`, `eventService.test.ts`, `bookingService.test.ts`)
- **Backend Integration Tests:** `2 skipped` in `tests/integration/api.integration.test.ts` because `MONGODB_TEST_URI` was not configured in the local `.env` at the time of this run. (Runs automatically against `mongo:7` in GitHub Actions CI and locally once `MONGODB_TEST_URI` is set.)
- **Frontend Component Tests:** `3 passed` (`1 test file` passed: `src/test/EventCard.test.tsx`)

## Backend Coverage (Unit Run)

| Area | % Statements | % Branch | % Functions |
| --- | --- | --- | --- |
| `src/services/` | 82.75% | 75.34% | 94.44% |
| `src/errors/AppError.ts` | 100% | 100% | 100% |
| `src/routes/` | 100% | 100% | 100% |
| `src/validators/` | 100% | 100% | 100% |
| All backend files (without integration DB) | 57.65% | 78.43% | 50.64% |

> **Note:** After configuring `MONGODB_TEST_URI` in `backend/.env`, run `npm run test:coverage` inside `backend/` and update this report with full integration coverage.

## Commands Executed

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

Test it here, https://gpacalculator-sigma-five.vercel.app/

# IIIT-NR B.Tech ECE Academic Analytics

Privacy-first local SGPA, CGPA, statistical distribution, and scenario analytics web application tailored to the Dr. Shyama Prasad Mukherjee International Institute of Information Technology, Naya Raipur (IIIT-NR) B.Tech ECE curriculum (effective July 2025).

## Core Capabilities

- **All 8 Semester Presets + Custom Mode**: Preloaded July 2025 curriculum including the customized 22-credit Semester 3 override (and optional 23-credit official reference toggle), transparent Semester 6/7/8 credit discrepancy alerts, and quick-pick titles from all 6 Multi-Disciplinary Minor (MDM) streams.
- **Exact Calculation & DP Distribution Engine**: Computes credit-weighted SGPA, cumulative Updated CGPA (`(prevCGPA × prevCredits + semWeightedPoints) / (prevCredits + semCredits)`), Minimum, Maximum, Exact Median via integer-scaled Dynamic Programming, and probability-weighted distributions when explicit probabilities are supplied.
- **Subject Assessment Panels**: Unlimited custom assessment components with blank-safe unknown marks, weightage validation, optional class average comparison, and configurable grade boundaries.
- **Interactive Scenario Simulator & History**: Grade sandbox, `+1` grade impact ranking, optional multi-semester history with explicit sync, and opt-in browser persistence.
- **Privacy-First Exports**: CSV report, printable PDF report, JSON configuration export/import, and complete data erasure.

## Local Setup & Verification

```bash
# Install dependencies
npm install

# Run automated mathematical & validation tests
npm test

# Type-check
npm run lint

# Start development server on port 3000
npm run dev

# Build production bundle
npm run build
```

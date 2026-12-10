# NAGRAKSHA – AI-Assisted Crime Risk & Emergency Response System

**A Smart City Public Safety and Incident Management Platform for Nagpur, Maharashtra.**

## Overview

NAGRAKSHA is a full-stack urban safety platform designed to improve public safety awareness and emergency coordination in Nagpur City.

The platform integrates geospatial crime-risk visualization, GPS-based risk-aware route recommendations, CCTV monitoring simulations, emergency SOS assistance, citizen reporting, and centralized incident management.

It provides four role-based interfaces for Citizens, Police Officers, Control Room Operators, and Administrators.

## Key Features

### 1. Role-Based Access Control
- Four separate user roles: Citizen, Police, Control Room, and Admin.
- Authentication and session management.
- Role-specific dashboards and permissions.

### 2. Geospatial Crime-Risk Visualization
- Interactive Google Maps integration.
- Nagpur-area risk indicators and geographical visualization.
- Incident, CCTV camera, and police station markers.
- Area-level risk representation.

### 3. GPS-Based Safe Route Recommendation
- Current-location access through GPS.
- Alternative route calculation.
- Risk-weighted route recommendations.
- Google Directions integration with fallback routing.

### 4. CCTV Monitoring and Event Detection
- Eight-camera surveillance interface.
- Simulated event detection for selected incident categories.
- Alert cooldown and incident review workflow.
- Human-in-the-loop verification.

### 5. Emergency SOS and Citizen Reporting
- Emergency SOS functionality.
- Women-safety assistance workflow.
- Citizen incident reporting.
- Location-aware emergency requests.

### 6. Police and Control Room Management
- Centralized incident tracking.
- Incident status and timeline management.
- Patrol unit assignment.
- CCTV status monitoring.
- Operational analytics and audit logs.

## Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React 19, TypeScript |
| Framework | TanStack Start |
| Routing | TanStack Router |
| Styling | Tailwind CSS 4 |
| Mapping | Google Maps JavaScript API |
| Visualization | Recharts |
| Build Tool | Vite |
| Testing | Vitest |
| Backend | TanStack Start server-side API |
| Security | PBKDF2 password hashing, session tokens |

## Project Architecture

- `src/routes/` – Application pages and role-based dashboards.
- `src/components/nagraksha/` – Reusable application components.
- `src/lib/nagraksha/` – Routing, geolocation, API client, sessions, and application data.
- `src/server/` – Server API and application data management.
- `src/test/` – Automated test cases.
- `public/` – Static assets.

## Installation and Setup

### Prerequisites
- Node.js
- npm
- Git

### Steps

1. Clone the repository:

   ```bash
   git clone https://github.com/YOUR_USERNAME/Nagraksha-AI-Assisted-Crime-Risk-Emergency-Response.git
   ```

2. Navigate to the project:

   ```bash
   cd Nagraksha-AI-Assisted-Crime-Risk-Emergency-Response
   ```

3. Install dependencies:

   ```bash
   npm install
   ```

4. Create your environment file:

   ```bash
   cp .env.example .env
   ```

   Add your own restricted Google Maps API key if required.

5. Start the development server:

   ```bash
   npm run dev
   ```

6. Open the local URL displayed in your terminal.

## Testing

Run automated tests:

```bash
npm test
```

Run lint checks:

```bash
npm run lint
```

Create a production build:

```bash
npm run build
```

## Future Enhancements

- Integration of verified real-world crime datasets.
- Validated machine learning-based crime-risk prediction.
- Live CCTV infrastructure integration.
- Advanced geospatial analytics.
- Real-time emergency service integration.
- Scalable production database integration.

## Important Project Disclaimer

NAGRAKSHA is a prototype and demonstration platform. CCTV event detection and sample incident information include simulated data. Risk indicators are not verified crime predictions, and route recommendations do not guarantee personal safety.

## Project Information

**Project:** NAGRAKSHA

**Domain:** AI-Assisted Public Safety, Geospatial Technology, Full-Stack Development

**Geographical Focus:** Nagpur, Maharashtra, India

**Developer:** Sejal Kashyap, Tejaswini Kadu and Vinay Chalsani 

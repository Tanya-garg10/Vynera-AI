# Vynera AI Complete Redesign Plan

## Current State Analysis

### Existing Architecture
- **Frontend**: React 19 + Vite + React Router v7
- **Styling**: Tailwind CSS v4 with custom design system
- **Animations**: Motion (Framer Motion)
- **Charts**: Recharts
- **Icons**: Lucide React
- **Backend**: Express.js + FastAPI (Python)
- **Integrations**: Superlinked SIE, Google Gemini, Supabase

### Current Design System
- **Colors**: Already aligned with brand (forest-black #050a08, ivory #f5f0e6, acid-lime #c4f000, sage #8a9a7a)
- **Typography**: Playfair Display (headings), Inter (body), JetBrains Mono (code)
- **Issue**: Many components still use violet/cyan from previous iteration

### Existing Pages
**Public**:
- LandingPage.tsx - Hero, features, how it works, demo
- SignInPage.tsx - Split layout auth
- SignUpPage.tsx - Registration
- ForgotPasswordPage.tsx - Password reset

**Authenticated**:
- OverviewPage.tsx - Dashboard with KPIs, charts, activity
- InboxPage.tsx - Multimodal input + unified stream
- OrderProcessingPage.tsx - Order details and clarification
- MatchingPage.tsx - Semantic matching workspace
- ApprovalCenterPage.tsx - Human approval workflow
- CustomersPage.tsx - Customer management
- CataloguePage.tsx - Product catalogue
- InventoryPage.tsx - Stock management
- AuditLogsPage.tsx - Activity timeline
- SettingsPage.tsx - Business policies and config

## Redesign Strategy

### Phase 1: Core Component Updates (Foundation)
1. **Sidebar.tsx** - Replace violet/cyan with lime/sage brand colors
2. **TopBar.tsx** - Update to brand colors
3. **UI Components** - Update Button, Card, Badge, Input, KPICard, StatCard with brand colors

### Phase 2: Public Website Redesign
1. **LandingPage.tsx** - Enhance with editorial hero, asymmetric layouts, grain overlays
2. **SignInPage.tsx** - Premium split layout with brand storytelling
3. **SignUpPage.tsx** - Consistent with sign-in
4. **ForgotPasswordPage.tsx** - Clean password reset flow

### Phase 3: Authenticated Application Redesign
1. **OverviewPage.tsx** - Business command center with editorial greeting, KPIs, AI visualization
2. **InboxPage.tsx** - Two-panel interface (composer + stream)
3. **OrderProcessingPage.tsx** - Polished order management with side panel
4. **MatchingPage.tsx** - Visual semantic matching workspace with pipeline animation
5. **ApprovalCenterPage.tsx** - Premium decision review interface
6. **CustomersPage.tsx** - Searchable intelligence profiles
7. **CataloguePage.tsx** - Attractive product catalogue with thumbnails
8. **InventoryPage.tsx** - Stock alerts and management
9. **AuditLogsPage.tsx** - Clean chronological audit timeline
10. **SettingsPage.tsx** - Modular settings sections

### Design Principles
- **Editorial Typography**: Large, confident Playfair Display headings
- **Asymmetric Layouts**: Break grid alignment for visual interest
- **Layered Surfaces**: Multiple bg levels with subtle borders
- **Grain Overlays**: Subtle texture for depth
- **Fine Borders**: 1px borders with low opacity
- **Elegant Shadows**: Multi-layered shadows for elevation
- **Motion**: Smooth transitions using Motion library
- **Accessibility**: Keyboard navigation, proper contrast

### Brand Color Application
- **Primary Actions**: Acid-lime (#c4f000) with forest-black text
- **Secondary Actions**: Sage (#8a9a7a) or muted tones
- **Success**: Success green (#7ab800)
- **Warning**: Amber (#e8a800)
- **Error**: Orange-red (#c44400)
- **Info**: Steel blue (#4a8acc)
- **Neutral**: Ivory text on forest-black backgrounds

### Integration Preservation
- Keep all existing API endpoints
- Maintain Superlinked SIE integration
- Keep Gemini integration
- Preserve Supabase auth
- Maintain business rules engine
- Keep human approval workflow

## Implementation Order
1. Core components (Sidebar, TopBar, UI components)
2. Public pages (Landing, Auth)
3. Overview page (first authenticated view)
4. Inbox and Order Processing
5. Matching and Approval Center
6. Customers and Products
7. Inventory and Analytics
8. Audit Logs and Settings
9. Testing and refinement

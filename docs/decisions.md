# SalesDesk CRM — Architectural & Implementation Decisions

## Decision Log

### ADR-001: Project Architecture and Technology Selection
- **Date:** 2026-11-18
- **Status:** Approved
- **Context:** The project requires a complete frontend implementation of SalesDesk CRM conforming to 43 primary route designs, 16 interaction patterns, 72 component types, 3 roles (Admin, Manager, Executive), and 5 responsive profiles.
- **Decision:**
  - Build with React 18 + TypeScript + Vite.
  - Configure Tailwind CSS with authoritative design tokens:
    - Sidebar: `#172348`
    - Primary: `#6558DC` / Primary-hover: `#5649CB`
    - Canvas Background: `#F6F7FC`
    - Surface: `#FFFFFF`
    - Border: `#DCE1EE`
    - Text: `#18213D` / Muted: `#667085`
    - Feedback: Success `#28A76A`, Warning `#E3A02B`, Danger `#DB5867`
    - Corner radii: Card 6px, Input/button 5px, Dialog 8px

### ADR-002: Complete 43-Page Coverage, True SVG Charts, and Strict Business Rule Enforcement
- **Date:** 2026-11-18
- **Status:** Approved
- **Context:** Audit of the initial prototype identified missing routes (D01 Login, D06 Notifications, D08 Profile, D10/D13/D16/D20/D24 Detail views, D25 Meetings, D32 Forecast, D40 Automations), placeholder charts, and unenforced closed-deal reopening restrictions.
- **Decision:**
  1. **True SVG Charts (`src/components/common/Charts.tsx`)**: Implemented custom SVG `FunnelChartSVG` (trapezoidal stage funnel), `LeadSourceDonutSVG` (multi-segment arc donut), and `StageBarChartSVG` matching the master reference images (`01-desktop-manager-dashboard.png` and `04-component-and-screen-overview.png`).
  2. **Complete Route & Detail Coverage**: Added dedicated routes for `/login` (D01), `/notifications` (D06), `/profile` (D08), `/leads/:id` (D10 3-column layout with 5 tabs), `/contacts/:id` (D13), `/companies/:id` (D16), `/deals/:id` (D20), `/meetings` (D25), `/automations` (D40), `/audit` (D41), and `/trash` (D42).
  3. **Business Rules Enforced**:
     - Closed `Won` and `Lost` deals cannot be reopened by non-admins (`currentUser.role !== 'admin'`).
     - URL-level 403 `PermissionDenied` (I16) blocks executives/managers from inspecting out-of-scope records via direct URL navigation.
     - Cross-lead and cross-contact phone/email duplicate detection (`checkDuplicate` — I04) displays existing record owner.
     - File attachments on Deals, Companies, and Leads enforce a strict 10 MB per-file limit (`AttachmentManager` — I10).
     - Dynamic Custom Fields (`CustomFieldsFormSection` — D37/I13) render in Lead, Contact, Company, and Deal forms and detail panels.
     - Contact Merge (`mergeContacts` — I09) reconciles duplicate contacts while preserving tags and deals.

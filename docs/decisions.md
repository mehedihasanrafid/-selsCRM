# SalesDesk CRM — Architectural & Implementation Decisions

## Decision Log

### ADR-001: Project Architecture and Technology Selection
- **Date:** 2026-11-18
- **Status:** Approved
- **Context:** The project requires a complete frontend implementation of SalesDesk CRM conforming to 43 primary route designs, 16 interaction patterns, 72 component types, 3 roles (Admin, Manager, Executive), and 5 responsive profiles.
- **Decision:**
  - Build with React 18 + TypeScript + Vite.
  - Use Tailwind CSS configured with exact design tokens:
    - Sidebar: `#172348`
    - Primary: `#6558DC` / Primary-hover: `#5649CB`
    - Canvas Background: `#F6F7FC`
    - Surface: `#FFFFFF`
    - Border: `#DCE1EE`
    - Text: `#18213D` / Muted: `#667085`
    - Feedback: Success `#28A76A`, Warning `#E3A02B`, Danger `#DB5867`
    - Corner radii: Card 6px, Input/button 5px, Dialog 8px
  - Use Lucide React for consistent icons.
  - Implement an in-memory reactive store (Zustand-like React Context with localStorage persistence) holding rich mock data for all 3 teams (Alpha, Bravo, Charlie), users, leads, contacts, companies, deals across multiple pipelines, activities, tasks, audit logs, trash items, and custom fields.
  - Include an interactive Role Switcher in the topbar to allow instant testing and verification of role-based data access (Executive vs Manager vs Admin).
  - Use HTML5 Drag and Drop / clean touch drag primitives for the Kanban board (D18).

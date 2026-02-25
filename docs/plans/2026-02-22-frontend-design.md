# VRX Frontend Design Update: Premium VR Refresh

**Date:** 2026-02-22
**Status:** Approved
**Topic:** Frontend Redesign (Stitch Integration)

## 1. Goal
Refresh the VRX application frontend to match the high-fidelity, premium "Pro-Tech" aesthetic seen in the Stitch mockups. The goal is a visual "WOW" factor without widespread structural code changes.

## 2. Approach: Hybrid Shell & Component Polish
We will use a theme-driven approach combined with tactical redesigns of high-impact components.

### 2.1 Theme & Design Tokens
We will define central design tokens in `index.css` using Tailwind v4 variables.
- **Backgrounds**: Midnight Blue (`#0f172a`), Deep Charcoal (`#1e293b`).
- **Accents**: Electric Violet (`#8b5cf6`), Neon Cyan (`#06b6d4`).
- **Gradients**: Premium gradients for banners and buttons.

### 2.2 Global Layout (The Shell)
- **Navbar**: Dark, semi-transparent background (`bg-slate-900/80`) with `backdrop-blur-md`.
- **Global Background**: The root background shift from `gray-50` to a subtle dark gradient.

### 2.3 Component Refinements
- **Glassmorphism Card**: A reusable `@utility` for semi-transparent, blurred card backgrounds.
- **Home Feed Welcome Banner**: Repurposed from a simple gradient to a high-fidelity glass card.
- **Buttons**: Unified "Pro" button style with micro-interactions and violet/cyan glows.

## 3. Tech Stack
- React 19
- Tailwind CSS 4
- Lucide React (for icons, if needed)

## 4. Verification Plan
- Manual visual check against Stitch screenshots.
- Ensure all legacy pages (Notifications, Profile) inherit the new tokens correctly.
- Run `npm run lint` and `npm run build` to ensure zero regressions.

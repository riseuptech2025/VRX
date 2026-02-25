# Premium VR Frontend Refresh Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Update the VRX frontend to a premium "Pro-Tech" aesthetic with midnight blue tones, neon accents, and glassmorphism.

**Architecture:** A theme-driven approach using Tailwind v4 custom properties for global styles, combined with targeted component updates for the Navbar and Feed.

**Tech Stack:** React 19, Tailwind CSS 4

---

### Task 1: Initialize Global Design Tokens
**Files:**
- Modify: `Frontend/src/index.css`

**Step 1: Write the failing test**
(N/A for global CSS variables, but we can verify presence of variables in the built CSS if needed).

**Step 2: Update index.css with design tokens**
```css
@import "tailwindcss";

@theme {
  --color-brand-midnight: #0f172a;
  --color-brand-charcoal: #1e293b;
  --color-brand-violet: #8b5cf6;
  --color-brand-cyan: #06b6d4;
  
  --background-image-vr-gradient: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
}

@utility card-glass {
  background-color: rgba(255, 255, 255, 0.05);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 0.75rem;
}

@layer base {
  body {
    background: var(--background-image-vr-gradient);
    color: #f8fafc;
  }
}
```

**Step 3: Verify build**
Run: `npm run build` in Frontend directory.
Expected: Build succeeds.

**Step 4: Commit**
```bash
git add Frontend/src/index.css
git commit -m "feat: initialize global design tokens and glassmorphism utility"
```

### Task 2: Redesign Navbar Shell
**Files:**
- Modify: `Frontend/src/components/Layout/Navbar.jsx`

**Step 1: Apply premium styles to Navbar**
Modify `Navbar.jsx` to use `card-glass` utilities and update colors.
- Change `bg-white shadow-sm` to `card-glass sticky top-0 z-50 border-b-0 m-4`.
- Update link colors from `text-gray-600` to `text-slate-300 hover:text-brand-cyan`.
- Update logo color to a gradient.

**Step 2: Commit**
```bash
git add Frontend/src/components/Layout/Navbar.jsx
git commit -m "feat: refresh navbar with glassmorphism and premium colors"
```

### Task 3: Refresh Home Feed Components
**Files:**
- Modify: `Frontend/src/pages/HomeFeed.jsx`

**Step 1: Update HomeFeed banner and layout**
- Update the welcome banner gradient to use `--color-brand-violet` to `--color-brand-cyan`.
- Apply `card-glass` to the banner container.

**Step 2: Commit**
```bash
git add Frontend/src/pages/HomeFeed.jsx
git commit -m "feat: update home feed banner to match premium aesthetic"
```

---

## Verification Plan

### Automated Tests
- Run `npm run lint` in the `Frontend` directory to ensure no syntax errors were introduced.
- Run `npm run test` in the `Backend` directory (though unrelated, ensures overall stability).

### Manual Verification
1. Launch the app (`npm run dev`).
2. Verify the background is now the deep midnight gradient.
3. Verify the Navbar has a blurred, semi-transparent background.
4. Check the Home Feed welcome banner for the new violet-to-cyan gradient.
5. Ensure all navigation links still function correctly.

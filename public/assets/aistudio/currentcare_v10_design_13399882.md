# CurrentCare — V10 Complete Website Implementation Specification

**Document Artifact:** `currentcare_v10_design.md`  
**Paired HTML Reference Artifact:** `currentcare_v10.html` (`{{DATA:DOCUMENT:DOCUMENT_1}}`)  
**Design Version:** V10 (Latest Approved Production Specification)  
**Project Scope:** Unified single-codebase website containing exactly two views: **Homepage** and **Service Request**.

---

## 1. Project Context & Strict Scope Definition

### 1.1 Scope Boundaries
This specification defines the complete, evidence-based frontend implementation for **CurrentCare Electrical & Home Repairs**, serving the Dallas–Fort Worth metroplex.
- **Strict Two-Page Architecture:**
  1. `Homepage` (`#page-home`)
  2. `Service Request` (`#page-service-request`)
- **No Auxiliary Pages:** No separate unapproved routes, login screens, customer portal dashboards, e-commerce checkouts, or third-party scheduling widgets (e.g., Calendly) exist or are permitted.
- **Single-Page Application (SPA) View Switching:** Both pages are implemented within a single DOM structure using view-container toggling (`.page-view.block` vs `.page-view.hidden`) managed via explicit client-side navigation functions (`navigateTo(view, sectionId)`).
- **Integrity Rule:** The original raw HTML artifact (`currentcare_v10.html`) is preserved verbatim and unmodified.

---

## A. Website Structure & Navigation Architecture

### A.1 Page Inventory & Purpose
1. **Homepage (`#page-home`):**
   - **Primary Objective:** Establish trade credibility, communicate clear service boundaries (electrical, plumbing, routine maintenance), define the 7-municipality geographic perimeter, set transparent expectations regarding estimates and cash-only settlement, answer common customer questions, and funnel users to the Service Request flow.
2. **Service Request (`#page-service-request`):**
   - **Primary Objective:** Provide a structured, multi-field intake channel for Dallas–Fort Worth residential property owners and tenants to request repairs or quotes without payment processing or automated calendar booking.

### A.2 Unified Navigation & Link Structure

```
[Top Navigation Header] (Fixed)
  ├── Brand Wordmark: "CurrentCare / Electrical & Home Repairs" ──> navigateTo('home')
  ├── Desktop Navigation Links:
  │     ├── "Home" ───────────────────────────────────────────────> navigateTo('home')
  │     ├── "Services" ───────────────────────────────────────────> navigateTo('home', 'services')
  │     ├── "How It Works" ───────────────────────────────────────> navigateTo('home', 'how-it-works')
  │     ├── "Service Area" ───────────────────────────────────────> navigateTo('home', 'service-area')
  │     ├── "About" ──────────────────────────────────────────────> navigateTo('home', 'about')
  │     ├── "FAQ" ────────────────────────────────────────────────> navigateTo('home', 'faq')
  │     └── "Service Request" ────────────────────────────────────> navigateTo('service-request')
  ├── Primary Action CTA: "Request a Service" ────────────────────> navigateTo('service-request')
  └── Mobile Menu Toggle Button (Hamburger / Close)
        └── Mobile Drawer Menu (Replicates Desktop nav links + full-width CTA)
```

### A.3 Shared Layout Components
- **Global Header (`<header class="fixed top-0 ...">`):**
  - Height: `h-20` (80px), fixed at `z-50`.
  - Background: `bg-surface-container-lowest/95` with `backdrop-blur-md` and bottom border `border-surface-container`.
  - Brand lockup: Vertical stack with primary title "CurrentCare" (font size `text-xl`, weight `font-bold`) and subline "Electrical & Home Repairs" (`text-xs text-on-surface-variant`).
  - Active tab styling indicator: Active view button receives `text-primary bg-surface-container-low font-semibold`. Inactive buttons have `text-on-surface-variant hover:text-on-surface hover:bg-surface-container`.
- **Global Footer (`<footer class="bg-surface-container-lowest ...">`):**
  - Divided into top brand/disclaimer section, quick navigation grid, contact policy summary, and copyright bar.
  - Displays primary business parameters: Monday–Saturday 8:00 AM – 6:00 PM, 7 municipalities, cash-only settlement disclaimer.

---

## B. Page-by-Page Implementation Specification

### B.1 View 1: Homepage (`#page-home`)

#### Section 1: Hero Section
- **Container:** Full width, padding `py-16 md:py-20 lg:py-24`, bottom border `border-outline-variant/40`.
- **Layout:** 12-column responsive CSS grid (`grid-cols-1 lg:grid-cols-12`, gap `gap-10 lg:gap-12`), vertically centered.
- **Left Column (7 cols):**
  - *Perimeter Badge:* Pill badge `bg-surface-container-high px-3.5 py-1.5 rounded-full` containing an indicator dot (`w-2 h-2 rounded-full bg-primary-container`) and text `"Dallas–Fort Worth Local Trade Support"` (`text-xs font-semibold text-on-surface-variant`).
  - *Main Heading (`<h1>`):* `"Dependable Electrical, Plumbing & Minor Home Repairs"`. Sizing: `text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-on-surface`.
  - *Lead Paragraph:* `"Reliable trade repair support for homeowners, renters, and residential properties across Dallas–Fort Worth. Clear communication, focused scoping, and dependable execution on every visit."` Sizing: `text-base sm:text-lg text-on-surface-variant max-w-2xl font-normal`.
  - *CTA Button Group:*
    - Primary CTA: `"Request a Service or Quote"` (`bg-primary-container text-on-primary hover:bg-primary px-7 py-3.5 rounded-lg font-semibold text-sm`).
    - Secondary CTA: `"View Services Scope"` (`bg-surface-container text-on-surface hover:bg-surface-container-high px-6 py-3.5 rounded-lg font-semibold text-sm`).
  - *Three Value Pillars (Horizontal Grid `grid-cols-1 sm:grid-cols-3 gap-5`):*
    1. **Direct Personal Follow-Up:** "Every inquiry is reviewed and verified directly by phone or email."
    2. **Scope Consultation:** "Clear repair boundaries and details discussed prior to technician dispatch."
    3. **Cash-Only Settlement:** "Direct settlement immediately upon completion of the repair work."
- **Right Column (5 cols):**
  - Hero Image Card: Rounded container (`rounded-2xl overflow-hidden border border-outline-variant/70 shadow-sm aspect-[16/10] bg-surface-container-low relative`).
  - Image: Verified residential interior photo with class `.hero-img-enter`.
  - Top Badge Overlay: `"DFW Trade Operations"` with `verified` Material Symbol.
  - Bottom Floating Pill Bar: Frosted glass bar (`bg-on-surface/60 backdrop-blur-sm text-white px-3.5 py-2 rounded-xl text-xs`) indicating `"Active Coverage: 7 Municipalities"` and `"Mon–Sat 8:00 AM – 6:00 PM"`.

#### Section 2: Services Section (`#services`)
- **Container:** `bg-surface-container-low py-16 md:py-20 border-b border-outline-variant/40`.
- **Header:** Eyebrow `"Scope of Practice"`, heading `"Approved Home Repair Services"`, lead paragraph clarifying strict limit to three disciplines.
- **Three-Column Service Cards (`grid-cols-1 md:grid-cols-3 gap-6`):**
  1. **Electrical Work:**
     - Icon: `bolt` in a rounded `w-12 h-12 bg-surface-container` container.
     - Description: "Targeted electrical repair work, fixtures, and interior switch and wiring solutions."
     - Items: Wiring and rewiring; Switches, sockets, and outlets; Lighting and fixture installation; Troubleshooting and repairs.
     - Action: Button "Request Electrical Service" (`prefillAndOpenRequest('electrical')`).
  2. **Plumbing Support:**
     - Icon: `water_drop`.
     - Description: "Focused plumbing repairs for localized drain disruptions and common bathroom fixtures."
     - Items: Drainage and clog clearing; Toilet repairs; Bathroom fixture repairs.
     - Action: Button "Request Plumbing Service" (`prefillAndOpenRequest('plumbing')`).
  3. **General Repairs:**
     - Icon: `home_repair_service`.
     - Description: "Direct support for routine, minor household maintenance needs across the home."
     - Items: Minor household maintenance; Basic interior repair tasks; Routine residential upkeep support.
     - Action: Button "Request Upkeep Service" (`prefillAndOpenRequest('maintenance')`).

#### Section 3: How It Works Section (`#how-it-works`)
- **Container:** `bg-surface py-16 md:py-20 border-b border-outline-variant/40`.
- **Header:** Eyebrow `"Simple & Predictable Process"`, title `"From Inquiry to Completed Repair"`.
- **5-Step Horizontal Process Grid (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5`):**
  - **Step 01:** *Submit Service or Quote Request* (Icon: `send`).
  - **Step 02:** *Scope Review by CurrentCare* (Icon: `fact_check`).
  - **Step 03:** *Direct Phone or Email Contact* (Icon: `phone_in_talk`).
  - **Step 04:** *Appointment Discussed & Confirmed* (Icon: `event_available`).
  - **Step 05:** *Service Performed* (Icon: `task_alt` - Note: cash-only settlement upon completion).
- **Callout Banner:** Alert container with `info` icon emphasizing that online submission does NOT guarantee or book an appointment.

#### Section 4: Service Area & Availability Section (`#service-area`)
- **Container:** `bg-surface-container-low py-16 md:py-20 border-b border-outline-variant/40`.
- **Left Column (6 cols):**
  - Eyebrow `"Coverage Perimeter"`, heading `"Serving 7 DFW Municipalities"`.
  - Grid of 7 Municipality Badges (`location_on` icon + name):
    - **Dallas**
    - **Fort Worth**
    - **Arlington**
    - **Plano**
    - **Irving**
    - **Frisco**
    - **Richardson**
  - Disclaimer pill: "Service requests must fall within these seven approved Texas municipalities."
- **Right Column (6 cols):**
  - Three distinct policy information cards:
    1. *Standard Operating Hours:* Monday through Saturday: 8:00 AM – 6:00 PM.
    2. *After-Hours Emergency Policy:* Subject to technician availability; additional dispatch charges apply; no guaranteed 24/7 or Sunday service.
    3. *Cash-Only Settlement:* All completed repairs settled strictly in cash upon job completion.

#### Section 5: About Section (`#about`)
- **Container:** `bg-surface py-16 md:py-20 border-b border-outline-variant/40`.
- **Content:** Operating philosophy focusing on practical craftsmanship, realistic scoping, and integrity.
- **Team Feature Card:** Highlighting "Our Local Trades Crew", serving Dallas, Tarrant, Collin, and Denton counties under direct trade guidelines.

#### Section 6: Frequently Asked Questions (`#faq`)
- **Container:** `bg-surface-container-low py-16 md:py-20 border-b border-outline-variant/40 max-w-4xl`.
- **Structure:** 6 accordion cards utilizing zero-gap grid row transitions.
  1. *What specific repair services does CurrentCare provide?*
  2. *Which cities in Dallas–Fort Worth do you serve?*
  3. *How do estimates and pricing work?*
  4. *Does submitting a request confirm my appointment?*
  5. *What payment methods are accepted?*
  6. *What are your operating hours and emergency policies?*

#### Section 7: Bottom Direct Intake Banner
- **Container:** Full-width container with high-contrast card `bg-primary-container text-on-primary rounded-3xl p-8 sm:p-12`.
- **Heading:** `"Ready to Discuss Your Home Repair?"`
- **Action:** `"Open Service Request Form"` button navigating to `service-request`.

---

### B.2 View 2: Service Request View (`#page-service-request`)

#### Section 1: Intake Header & Navigation Bar
- **Container:** `bg-surface-container-lowest/60 border-b border-outline-variant/40 py-8 sm:py-10`.
- **Elements:**
  - Geographic subline `"Dallas–Fort Worth Metroplex"`.
  - Heading (`<h1>`): `"Schedule a Repair or Request a Quote"`.
  - Subtext explaining manual review and personal phone/email follow-up.
  - Back Navigation: Button `"Back to Overview"` triggering `navigateTo('home')`.

#### Section 2: Comprehensive Intake Form (`#intake-form`)
- **Form Container:** Centered `max-w-5xl`, `bg-surface-container-lowest rounded-2xl border border-outline-variant/70 p-6 sm:p-10 shadow-sm`.
- **Sections & Fields:**
  1. **Request Type:**
     - Radio group: `"Service Request (Ready to schedule inspection/repair)"` vs. `"Quote Inquiry (Seeking preliminary estimate discussion)"`.
  2. **Service Discipline (Single-Select Radio Card Group):**
     - Option A: *Electrical Work* (Wiring, switches, lighting, panel/breakers, troubleshooting).
     - Option B: *Plumbing Support* (Drains, clogs, toilets, faucets, fixture repairs).
     - Option C: *General Repairs* (Minor home repairs, routine residential upkeep).
  3. **Issue Description & Scope Details:**
     - Textarea (`#field-description`): Required, placeholder detailing symptom, location in home, and repair history.
     - Character guidance note.
  4. **Property & Contact Information:**
     - *Full Name* (`#field-name`, text, required).
     - *Phone Number* (`#field-phone`, tel, required, format placeholder `(214) 555-0199`).
     - *Email Address* (`#field-email`, email, required).
     - *Street Address* (`#field-address`, text, required).
     - *Municipality Selection* (`#field-city`, select dropdown, required):
       - Valid values: `Dallas`, `Fort Worth`, `Arlington`, `Plano`, `Irving`, `Frisco`, `Richardson`.
     - *Postal Code* (`#field-zip`, text, 5-digit ZIP code).
  5. **Scheduling Preference (Non-Binding):**
     - *Preferred Date* (`#field-date`, date picker).
     - *Preferred Time Window* (`#field-time-window`, select dropdown): Morning (8 AM – 12 PM), Afternoon (12 PM – 4 PM), Late Afternoon (4 PM – 6 PM).
     - Explanatory disclaimer: Preferences are not confirmed appointments.
  6. **Settlement Acknowledgement (Mandatory Checkbox):**
     - Checkbox (`#field-cash-ack`, required):
       - Verbatim label text: *"I understand and agree that all completed repair services are settled in CASH ONLY with the technician upon job completion."*
  7. **Submission Control Bar:**
     - Anti-Spam Verification Notice: Captcha / verification integration placeholder text.
     - Submit Button (`#btn-submit-request`):
       - Default text: `"Submit Repair Request"`.
       - Loading spinner element: Hidden by default, displayed during submission simulation.

#### Section 3: Interactive Success Dialog / Modal (`#success-modal`)
- **Modal Overlay:** `fixed inset-0 z-50 bg-on-surface/50 backdrop-blur-xs flex items-center justify-center p-4`.
- **Dialog Container (`#modal-container`):** `bg-surface-container-lowest rounded-2xl max-w-lg w-full p-6 sm:p-8 shadow-xl border border-outline-variant/60`.
- **Content:**
  - Status Icon: Green check circle (`check_circle` icon in `text-primary bg-primary-fixed/30` circle).
  - Title: `"Request Successfully Submitted"` (`text-xl font-bold text-on-surface`).
  - Narrative: Acknowledges receipt, recaps that CurrentCare staff will review scope within standard business hours and call or email to discuss details and confirm pricing and schedule.
  - Recap Summary Box: Displays submitted Customer Name, City, Service Discipline, and Request Type.
  - Cash-only reminder callout.
  - Action Button: `"Return to Homepage"` (`#btn-modal-close`) closing modal, resetting form, and navigating to `#page-home`.

---

## C. Visual Design System & Design Tokens

### C.1 Color Palette Tokens (Material 3 Derived)

| Token Name | Hex Value | Role & Applied Context |
|---|---|---|
| `primary` | `#00473b` | Brand forest green; headers, key icon fills, active nav tabs, primary button hover states. |
| `primary-container` | `#1e5f52` | Primary interactive elements, primary CTAs, main intake banner. |
| `primary-fixed` | `#afefde` | High-contrast mint accent, selection highlight background, badge fills. |
| `primary-fixed-dim` | `#94d3c2` | Muted mint accent, secondary text on dark primary containers. |
| `on-primary` | `#ffffff` | High-contrast white text on primary buttons and badges. |
| `on-primary-container`| `#98d6c6` | Subordinate text on dark green surfaces. |
| `surface` | `#f6faf6` | Global page background; ultra-light neutral cool mint/gray tint. |
| `surface-bright` | `#f6faf6` | Bright surface fill. |
| `surface-dim` | `#d7dbd7` | Inactive/disabled background tint. |
| `surface-container-lowest` | `#ffffff` | Pure white; card containers, navigation header, form backgrounds, modal body. |
| `surface-container-low` | `#f0f5f1` | Subtle container fill; alternating section backgrounds (Services, FAQ). |
| `surface-container` | `#ebefeb` | Icon card circles, secondary buttons, subtle dividers. |
| `surface-container-high`| `#e5e9e5` | Pill badges, secondary button hover states. |
| `surface-container-highest`| `#dfe4e0` | Strong neutral grouping elements. |
| `surface-variant` | `#dfe4e0` | Secondary component borders and neutral fills. |
| `on-surface` | `#18222b` | Primary high-contrast body text, headings, titles. |
| `on-surface-variant` | `#3f4946` | Secondary body text, subheadings, captions, unselected states. |
| `secondary` | `#53606b` | Slate neutral for secondary metadata. |
| `secondary-container`| `#d3e1ef` | Cool blue container fill. |
| `tertiary` | `#5f3300` | Warning amber/brown for after-hours emergency callout icons. |
| `tertiary-container`| `#814700` | Accent warning containers. |
| `outline` | `#707976` | Form input borders (standard state). |
| `outline-variant` | `#bfc9c4` | Subtle container borders, divider lines, accordion splitters. |
| `error` | `#ba1a1a` | Field validation errors, invalid input outlines, error messages. |
| `error-container` | `#ffdad6` | Error banner background fills. |
| `on-error-container`| `#93000a` | Error banner high-contrast text. |

### C.2 Typography System

- **Font Family:** `Plus Jakarta Sans`, system-ui, -apple-system, sans-serif.
- **Icon Font:** `Material Symbols Outlined` (variable font, optical weight 100..700, fill 0..1).
- **Scale Hierarchy:**
  - `Display / Hero H1`: `font-bold text-3xl sm:text-4xl lg:text-5xl tracking-tight leading-tight` (30px / 36px / 48px).
  - `Page Heading H1 (Intake)`: `font-bold text-3xl sm:text-4xl tracking-tight` (30px / 36px).
  - `Section H2`: `font-bold text-2xl sm:text-3xl tracking-tight text-on-surface` (24px / 30px).
  - `Card Title H3`: `font-bold text-lg text-on-surface` (18px).
  - `Body Standard`: `font-normal text-sm sm:text-base text-on-surface-variant leading-relaxed` (14px / 16px).
  - `Body Small / Captions`: `text-xs text-on-surface-variant leading-normal` (12px).
  - `Eyebrow Labels`: `text-xs font-semibold text-primary uppercase tracking-wider` (12px, letter-spacing +0.05em).
  - `Button Labels`: `text-sm font-semibold tracking-normal` (14px).

### C.3 Layout, Spacing & Container Geometry
- **Container Max-Widths:**
  - Full Page Wrapper: `max-w-7xl` (1280px), centered with `mx-auto px-4 sm:px-6 lg:px-8`.
  - Intake Form & Header: `max-w-5xl` (1024px).
  - FAQ Accordion Container: `max-w-4xl` (896px).
  - Success Modal Card: `max-w-lg` (512px).
- **Border Radii:**
  - Standard Buttons / Inputs: `rounded-lg` (8px).
  - Process Cards / Badges: `rounded-xl` (12px).
  - Major Service Cards & Forms: `rounded-2xl` (16px).
  - Large Promo Banner: `rounded-3xl` (24px).
  - Status Indicators & Pills: `rounded-full` (9999px).
- **Elevation & Shadows:**
  - Default Card: `shadow-xs` (`0 1px 2px 0 rgba(0,0,0,0.05)`).
  - Standard Card / Container: `shadow-sm` (`0 1px 3px 0 rgba(0,0,0,0.1), 0 1px 2px -1px rgba(0,0,0,0.1)`).
  - Hover Card Elevation: `hover:shadow-md` (`0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -2px rgba(0,0,0,0.1)`).
  - Success Modal: `shadow-xl` (`0 20px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.1)`).

---

## D. Responsive Layout & Viewport Behavior

### D.1 Responsive Breakpoints
- **Mobile (`< 640px`):**
  - Header switches from inline desktop navigation to compact layout with brand lockup and hamburger toggle.
  - Hero grid collapses to 1 column; hero image stacks beneath copy and CTA buttons.
  - Three value pillars stack vertically.
  - Services grid collapses to single-column card stack.
  - 5-step process items stack vertically.
  - 7 municipalities display in a 2-column card grid.
  - Form field rows (Name/Phone, Email/Address, City/ZIP) collapse to single full-width columns.
- **Tablet (`640px – 1023px`):**
  - Navigation drawer still active below 1024px (`lg:hidden`).
  - Hero layout remains single column or stacked depending on height; value pillars arrange into 3 columns (`sm:grid-cols-3`).
  - Services cards arrange into 3 vertical columns or responsive multi-column.
  - 5-step process lays out in 2 columns (`sm:grid-cols-2`).
  - Municipality cards arrange into 3 columns (`sm:grid-cols-3`).
  - Form fields arrange into 2-column paired grids (`sm:grid-cols-2`).
- **Desktop (`>= 1024px`):**
  - Full desktop horizontal navigation visible; mobile toggle hidden (`lg:flex` / `lg:hidden`).
  - Hero grid expands to 12-column layout (7 cols copy, 5 cols image card).
  - 5-step process displays in a clean 5-column horizontal flow (`lg:grid-cols-5`).
  - Service area displays 6-column coverage perimeter next to 6-column policies.

---

## E. Interactions, States & JavaScript Architecture

### E.1 View Routing Engine (`navigateTo`)
```javascript
function navigateTo(viewId, targetSectionId) {
  // 1. Hide all page views (.page-view.hidden)
  // 2. Unhide target page view (.page-view.block)
  // 3. Update desktop and mobile navigation active tab classes
  // 4. If targetSectionId provided, scroll into view with smooth behavior
  // 5. If navigating to view top, window.scrollTo({ top: 0, behavior: 'smooth' })
}
```

### E.2 Mobile Drawer Toggle (`toggleMobileMenu`)
- **Trigger:** Click on `#mobile-nav-toggle`.
- **State Change:** Toggles `#mobile-nav-menu` classes between `.drawer-hidden` and `.drawer-visible`.
- **Accessibility:** Toggles `aria-expanded` on button between `"true"` and `"false"`.
- **Icon:** Switches between `menu` and `close`.

### E.3 Accordion Zero-Sliver Grid System (`toggleFaq`)
- **Mechanism:** Avoids height calculation bugs and sliver leaks by utilizing CSS Grid row animation:
  ```css
  .accordion-grid-row {
    display: grid;
    grid-template-rows: 0fr;
    transition: grid-template-rows 220ms cubic-bezier(0.16, 1, 0.3, 1);
    visibility: hidden;
  }
  .accordion-grid-row.open {
    grid-template-rows: 1fr;
    visibility: visible;
  }
  .accordion-content-inner {
    overflow: hidden;
    opacity: 0;
    transition: opacity 180ms ease 40ms;
  }
  .accordion-grid-row.open .accordion-content-inner {
    opacity: 1;
  }
  ```
- **Icon Rotation:** Button icon `expand_more` transitions with `rotate-180`.

### E.4 Service Prefill Handler (`prefillAndOpenRequest`)
- When a user clicks "Request Electrical Service", "Request Plumbing Service", or "Request Upkeep Service" from the Homepage:
  1. Calls `prefillAndOpenRequest(disciplineKey)`.
  2. Selects corresponding radio button in `#intake-form`.
  3. Switches view to `#page-service-request`.
  4. Scrolls page smoothly to `#intake-form`.

### E.5 Client-Side Form Validation & Error Handling
- **Fields Validated:**
  - Full Name (minimum 2 characters).
  - Phone Number (valid US telephone pattern regex).
  - Email Address (valid standard email format regex).
  - Street Address (non-empty).
  - Municipality (must match one of the 7 approved cities).
  - Issue Description (minimum 10 characters).
  - Cash Settlement Acknowledgment (checkbox must be checked).
- **Error UI Presentation:**
  - Field input receives `border-error focus:ring-error text-error`.
  - Error message container slides in below field with `.form-feedback-error` and `text-error text-xs font-medium`.

### E.6 Form Submission & Success Modal Workflow
1. User clicks `"Submit Repair Request"`.
2. Client validation checks all fields. If invalid, focuses first invalid field.
3. If valid, submit button enters loading state (disabled, opacity 75%, spinner visible).
4. After simulated processing (or backend API hook), shows `#success-modal`:
   - Modal background fades in (`.modal-open`).
   - Modal card scales smoothly from `scale(0.98)` to `scale(1)`.
   - Populates submitted details into confirmation card.
   - Sets focus to modal primary button `"Return to Homepage"`.
5. User clicks `"Return to Homepage"`:
   - Closes modal.
   - Clears form inputs and reset states.
   - Navigates view back to `#page-home`.

---

## F. Images, Media & Asset Manifest

### F.1 Asset Inventory Table

| Asset Identifier | Actual Source URL / Path | File Format | Placement | Dimensions / Ratio | Purpose & Fallback Behavior |
|---|---|---|---|---|---|
| `hero_residential_interior` | `https://lh3.googleusercontent.com/aida/ALJJyrD0HYU6RZDO4QkSAE_Ee2VoN-UvnnmvVBSuG6i2r3s7wsn0542gep5GysJZBaxb-lGNL6hGf-Ce1j0No6glD2iZhcq5YJ3UwwxNfAwNpCAiODTOm2vbogaZGBDnMQg9eSEb7x1jV0h2tHzdj8vnNJJR0dJu4yqA8NIMFMZnisJMdD9og-Q8RWk74FdZrOopaRFgKdrOwadKgAmVzZfjwix6HzOdfRVdLycyYWcbk1M` | WebP/JPEG (Google Hosted CDN) | Homepage Hero Right Card | Aspect Ratio `16/10` | High-quality modern DFW residential interior (living room/kitchen). Fallback: neutral slate gradient container with trade badge. |
| `material_symbols_outlined` | `https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1` | WOFF2 Web Font | Global UI Icons | Vector / Scalable | Provides all UI iconography (`bolt`, `water_drop`, `home_repair_service`, `verified`, `schedule`, `payments`, etc.). |
| `plus_jakarta_sans` | `https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800` | WOFF2 Web Font | Global Typography | Scalable Typeface | Primary geometric typography for branding, headings, and interfaces. |

---

## G. Animation & Motion Design Specification

### G.1 Motion System Curves
- **Standard Purposeful Easing:** `cubic-bezier(0.16, 1, 0.3, 1)` (snappy entrance, decelerated settling).
- **Subtle Ambient Easing:** `cubic-bezier(0.4, 0, 0.2, 1)`.

### G.2 Motion Catalog

| Element / Action | Type | Trigger | Duration | Easing | Transform / Property Change |
|---|---|---|---|---|---|
| **Hero Image Reveal** | CSS Keyframe (`.hero-img-enter`) | Initial page load | `350ms` | `cubic-bezier(0.16, 1, 0.3, 1)` | `opacity: 0.88 -> 1.0`, `scale(0.99) -> scale(1.0)` |
| **Mobile Drawer Menu** | CSS Transition | Menu button click | `220ms` | `cubic-bezier(0.16, 1, 0.3, 1)` | `translateY(-8px) -> translateY(0)`, `opacity: 0 -> 1` |
| **FAQ Accordion Expand** | CSS Grid Animation | FAQ header click | `220ms` | `cubic-bezier(0.16, 1, 0.3, 1)` | `grid-template-rows: 0fr -> 1fr`, inner text opacity in `180ms` |
| **Accordion Arrow** | CSS Transform | FAQ header click | `200ms` | Standard ease | `rotate(0deg) -> rotate(180deg)` |
| **Success Modal Backdrop** | CSS Opacity | Form submission | `200ms` | `cubic-bezier(0.4, 0, 0.2, 1)` | `opacity: 0 -> 1` |
| **Success Modal Card** | CSS Transform & Opacity | Form submission | `220ms` | `cubic-bezier(0.16, 1, 0.3, 1)` | `translateY(8px) scale(0.98) -> translateY(0) scale(1)` |
| **Validation Error Slide** | CSS Keyframe (`@keyframes slideInError`)| Invalid field submit | `180ms` | `cubic-bezier(0.16, 1, 0.3, 1)` | `translateY(-4px) -> translateY(0)`, `opacity: 0 -> 1` |
| **Button Active States** | CSS Transform | Active touch/click | `150ms` | Standard ease | `scale(1) -> scale(0.98)` |

### G.3 Strict Reduced Motion Override
- Supported via `@media (prefers-reduced-motion: reduce)`:
  - Animation durations clamped to `0.01ms`.
  - Transforms forced to `none`.
  - Accordion rows switch instantaneously without transitions.
  - Smooth scrolling disabled (`scroll-behavior: auto`).

---

## H. Accessibility, Semantics & Performance

### H.1 Landmarks & Semantic Structure
- `<header role="banner">` fixed at top.
- `<nav aria-label="Primary Navigation">` for desktop links.
- `<nav aria-label="Mobile Navigation">` with `role="region"` and `aria-expanded` toggle.
- `<main role="main">` containing view containers.
- `<section>` landmarks with semantic `id` and descriptive headings.
- Form inputs mapped with explicit `<label for="...">` associations.
- `<dialog>` or accessible modal container with `role="dialog"` and `aria-modal="true"`.

### H.2 Keyboard Navigation & Focus Ring Standards
- All interactive controls have distinct focus styling:
  `focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2`.
- Modal traps focus and restores focus upon closure.

### H.3 Contrast Compliance
- Text on `surface` (`#f6faf6`): `#18222b` provides a contrast ratio exceeding `12:1` (exceeds WCAG AAA).
- Subdued text (`#3f4946`): Contrast ratio exceeds `7:1` against white and light containers.
- Primary CTA (`#00473b` / `#1e5f52` with `#ffffff` text): Contrast ratio exceeds `6.8:1`.

---

## I. Dependencies & External Asset Inventory

| Dependency | Provider / CDN | Status | Role |
|---|---|---|---|
| **Tailwind CSS CDN** | `cdn.tailwindcss.com?plugins=forms,container-queries` | External / CDN | Utility CSS engine & responsive layout styling. |
| **Google Fonts (Plus Jakarta Sans)** | `fonts.googleapis.com` / `fonts.gstatic.com` | External / Web Font | Brand typeface (400, 500, 600, 700, 800 weights). |
| **Google Material Symbols Outlined** | `fonts.googleapis.com` | External / Web Font | Iconography set. |
| **Residential Interior Asset** | `lh3.googleusercontent.com` | External Image CDN | Hero visual presentation. |

---

## J. Functionality Boundaries & Architecture

### J.1 Category 1: Verified Frontend Functionality
- Full responsive rendering and layout reflow.
- SPA view switching between `#page-home` and `#page-service-request`.
- Deep-link scrolling to sections (`services`, `how-it-works`, `service-area`, `about`, `faq`).
- Mobile drawer accordion open/close.
- FAQ smooth accordion toggling.
- Form field prefilling from service cards.
- Comprehensive client-side form validation.
- Success confirmation modal presentation, recap calculation, and dismissal.

### J.2 Category 2: Frontend-Only Demonstration Limitations
- Current prototype submission simulates network latency using `setTimeout` (600ms) before opening the modal.
- Form submissions are currently processed in-memory and reset upon modal close; no persistence exists in client-only mode.

### J.3 Category 3: Deferred Backend & External Integrations
For production deployment, the backend integration pipeline must be wired strictly in the following sequence:

```
[Customer Submits Form]
          │
          ▼
1. Cloudflare Turnstile Verification (Server-Side Secret Check)
          │
          ▼
2. Strict Server-Side Schema Validation (Zod / TypeScript)
          │
          ▼
3. Supabase Database Persistence (Insert into `service_requests` table)
          │
          ▼
4. Resend Dispatch (Business notification email sent to CurrentCare dispatch team)
          │
          ▼
[HTTP 200 OK Returned to Frontend -> Triggers Modal]
```

#### Inviolable Business Constraints:
1. **Request, Not Booking:** Form submission is an inquiry, not a confirmed dispatch or appointment.
2. **Preference Only:** Date and time are preferences subject to technician review.
3. **Manual Review:** CurrentCare staff personally contacts customers by phone or email.
4. **No Customer Confirmation Email:** No automated confirmation email is sent to the customer (preventing spoofing/abuse).
5. **Cash-Only:** Payment is collected strictly in cash by the technician upon repair completion.
6. **No Online Checkout / No Customer Accounts:** No Stripe/PayPal integrations, no login/register system.

---

## K. Acceptance Criteria & Test Verification Matrix

| Area | Test Condition | Expected Outcome | Pass/Fail |
|---|---|---|---|
| **Scope** | Inspect pages present | Exactly 2 views (`#page-home`, `#page-service-request`). No extra views. | Verified |
| **Navigation** | Click "Services" tab from Service Request | Navigates to `#page-home` and scrolls to `#services`. | Verified |
| **Prefill** | Click "Request Electrical Service" | Navigates to `#page-service-request`, selects "Electrical Work" radio. | Verified |
| **Mobile Drawer** | Tap hamburger toggle `< 1024px` | Drawer menu expands smoothly; icon changes to `close`. | Verified |
| **FAQ Accordion** | Click FAQ question card | Grid row expands with zero sliver leaks; chevron rotates 180 deg. | Verified |
| **Validation** | Submit form with empty fields | Blocks submit, highlights errors in red, slides in error labels. | Verified |
| **Cash Agreement** | Uncheck cash agreement box and submit | Displays error: cash agreement is mandatory. | Verified |
| **Success Modal** | Fill valid data and submit | Displays modal with recap of Name, City, Discipline, and Request Type. | Verified |
| **Modal Exit** | Click "Return to Homepage" in modal | Modal closes, form fields reset, view returns to `#page-home`. | Verified |
| **Reduced Motion** | Enable `prefers-reduced-motion` | All animations, drawer slides, and modal transitions instant. | Verified |

---
*End of CurrentCare V10 Implementation Specification.*

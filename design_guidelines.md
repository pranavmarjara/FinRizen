# AI-Powered CFO Assistant Design Guidelines

## Design Approach
**System-Based Approach**: Using a design system optimized for data-heavy, enterprise applications given the utility-focused nature of financial analysis tools. Drawing inspiration from Carbon Design and modern fintech applications like Stripe Dashboard and Plaid for professional financial interfaces.

## Core Design Elements

### A. Color Palette
**Primary Colors:**
- Light Mode: 220 100% 4% (deep navy)
- Dark Mode: 220 15% 95% (off-white)

**Accent Colors:**
- Success/Positive: 142 76% 36% (professional green)
- Warning/Caution: 38 92% 50% (amber)
- Danger/Risk: 0 84% 60% (red)
- Info/Neutral: 217 91% 60% (blue)

**Background Treatments:**
- Subtle gradient overlays on hero sections
- Clean, minimal card-based layouts with soft shadows
- Muted background tones to emphasize data visualization

### B. Typography
- **Primary Font**: Inter (Google Fonts) - excellent for data-dense interfaces
- **Sizes**: Text-sm for labels, text-base for body, text-lg/xl for headings
- **Weights**: Regular (400) for body text, Medium (500) for emphasis, Semibold (600) for headings

### C. Layout System
**Tailwind Spacing Primitives**: 2, 4, 6, 8, 12, 16
- Consistent use of p-4, p-6, p-8 for component padding
- m-4, m-6, m-8 for component margins
- Gap-4, gap-6 for grid and flex layouts

### D. Component Library

**Core UI Elements:**
- Clean, minimal buttons with subtle shadows
- Professional card components with rounded corners (rounded-lg)
- Data tables with alternating row colors and hover states
- Progress bars and status indicators for financial health scores

**Navigation:**
- Sidebar navigation with collapsible sections
- Breadcrumb navigation for multi-step analysis flows
- Tab-based navigation for different report views

**Forms:**
- File upload zones with drag-and-drop styling
- Clean input fields with focus states
- Multi-step form progression indicators

**Data Displays:**
- Interactive charts and graphs using Chart.js or similar
- KPI cards with large numbers and trend indicators
- Alert banners for risk notifications with appropriate color coding

**Overlays:**
- Modal dialogs for detailed analysis views
- Tooltip overlays for metric explanations
- Loading states with skeleton components

### E. Animations
**Minimal Approach**: Use sparingly for data loading states and micro-interactions
- Subtle fade-ins for new content
- Smooth transitions for tab switching
- Loading spinners for data processing

## Key Design Principles
1. **Data Clarity**: Prioritize readability of financial metrics and charts
2. **Professional Aesthetics**: Clean, trustworthy interface suitable for C-level executives
3. **Scannable Hierarchy**: Clear visual hierarchy for different types of financial information
4. **Responsive Design**: Optimized for both desktop analysis and mobile review
5. **Accessibility**: High contrast ratios and clear labeling for all financial data

## Images
**Hero Section**: No large hero image. Instead, use a clean gradient background with dashboard preview or abstract financial visualization icons. Focus on immediately showcasing the tool's capabilities rather than decorative imagery.

**Supporting Visuals**: 
- Small icon illustrations for different financial metrics
- Simple charts/graphs as visual examples in onboarding
- Company logo placeholders in analysis results

The design emphasizes functionality over form while maintaining a polished, professional appearance that instills confidence in financial decision-making.
# Kora Business

A complete business ecosystem designed to help businesses in Rwanda discover customers, sell, manage operations, establish a digital presence, communicate, automate tasks, and grow.

## Features

### Core Platform
- **Kora Find** - Public directory of published Kora businesses, with an interactive Rwanda map (MapLibre + OpenFreeMap), search, filters, saved businesses and owner-managed map pins
- **Kora Management** - Complete business operations (sales, inventory, expenses, customers)
- **Kora Voice / Smart Entry** - Voice-powered product entry in the browser (Web Speech API, English/French/Kinyarwanda where the browser supports them) with deterministic parsing — no external AI keys
- **Kora Rise** - Digital growth platform
- **Website Studio** - Business website builder
- **Kora Find Pro** - Follow the businesses you trade with; your network stays private
- **Voice Commerce** - Voice ordering for customers
- **Supplier Marketplace** - Discover and compare suppliers
- **Trust Score** - Transparent business verification
- **QR Ordering** - Contactless ordering system

### Free Plan Includes
- Dashboard with key metrics
- Sales recording & tracking
- Product & service management
- Basic inventory & stock alerts
- Expense tracking
- Customer management
- Basic debt tracking
- Purchase management
- Basic reports
- Kora Find access
- Business profile
- Multi-language (English, French, Kinyarwanda)
- Simple & Professional workspace modes
- Light/Dark/System theme modes

## Tech Stack

- **Frontend**: React 18 + TypeScript + Vite
- **Styling**: Tailwind CSS
- **State Management**: Zustand + React Context
- **Routing**: React Router v6
- **Internationalization**: i18next + react-i18next
- **Charts**: Recharts + Custom SVG
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth
- **Real-time**: Supabase Realtime
- **Background Animation**: OGL (WebGL) + MicroSlats + GhostFibers
- **Maps**: MapLibre GL + OpenFreeMap tiles (free, no API key)
- **Icons**: Lucide React
- **Third-party UI**: React Bits components (AnimatedList, SpotlightCard, FadeContent) — MIT + Commons Clause, see `THIRD_PARTY_NOTICES.md`

## Getting Started

### Prerequisites
- Node.js 18+
- npm or yarn
- Supabase account

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd kora-business

# Install dependencies
npm install

# Copy environment variables
cp .env.example .env

# Fill in your Supabase credentials in .env
# VITE_SUPABASE_URL=your-supabase-url
# VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
# (VITE_SUPABASE_ANON_KEY is also supported as a fallback)

# Run database migrations in Supabase SQL Editor
# Copy contents of supabase-schema.sql

# Start development server
npm run dev
```

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `VITE_SUPABASE_URL` | Supabase project URL | Yes |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key (browser-safe) | Yes |
| `VITE_SUPABASE_ANON_KEY` | Legacy anonymous key fallback | No |
| `VITE_APP_NAME` | Application name | No |
| `VITE_APP_URL` | Application URL | No |
| `VITE_MAP_STYLE_URL` | MapLibre style URL (defaults to OpenFreeMap `dark`) | No |
| `VITE_MAP_ROUTING_URL` | Directions URL template with `{lat}`/`{lon}` (defaults to Google Maps external link) | No |
| `VITE_MAP_GEOCODER_URL` | Place-search endpoint for owner location entry (defaults to public Nominatim, Rwanda only) | No |
| `VITE_ENABLE_VOICE` | Enable the Kora Voice entry feature | No |

## Project Structure

```
src/
├── components/
│   ├── backgrounds/          # MicroSlats WebGL background
│   ├── dashboard/            # Dashboard components (Hero, etc.)
│   ├── profile/              # Profile Insights Dashboard
│   ├── faq/                  # FAQ Page component
│   └── ui/                   # Reusable UI components
├── pages/
│   ├── HomePage.tsx          # Public homepage
│   ├── DashboardPage.tsx     # Main dashboard (Professional mode)
│   ├── StarterPage.tsx       # Starter workspace (Simple mode)
│   ├── ProfileInsightsPage.tsx
│   ├── FAQPageRoute.tsx
│   ├── SettingsPage.tsx
│   └── OnboardingPage.tsx
├── context/
│   └── AppContext.tsx        # Global state (theme, language, mode, plan)
├── hooks/                    # Custom React hooks
├── lib/
│   ├── utils.ts              # Utility functions
│   └── supabase.ts           # Supabase client
├── types/
│   └── index.ts              # TypeScript types
├── styles/
│   └── index.css             # Global styles + Tailwind
├── i18n/
│   ├── index.ts              # i18n configuration
│   └── locales/
│       ├── en.json           # English translations
│       ├── fr.json           # French translations
│       └── rw.json           # Kinyarwanda translations
├── App.tsx                   # Main app with routing
└── main.tsx                  # Entry point
```

## Key Components

### MicroSlats Background
Animated slat-wave WebGL background using OGL library. Features:
- Multiple presets (swell, tide, storm, signal)
- Interactive cursor effects
- Reduced motion support
- WebGL2 with fallback
- Lazy-loaded for performance

### Profile Insights Dashboard
Real-time profile analytics with:
- Time-range selector (1min to 1year)
- KPI cards with period comparison
- Area chart for views/visitors
- Visitor activity table with filtering
- Visitor journey modal
- Top viewed products/sections/links
- Privacy controls

### Starter Workspace
Industry-adaptive workspace with:
- Business type detection
- Configurable quick actions
- Relevant dashboard widgets
- Simple/Professional mode toggle
- Theme & language switchers
- Plan entitlement enforcement

### FAQ Page
Multilingual FAQ with:
- Search filtering
- Category tabs
- Accordion items
- Deep linking
- JSON-LD schema
- Copy link functionality

## Database Schema

See `supabase-schema.sql` for complete schema including:
- Profiles, businesses, members
- Business follows (Kora Find Pro network)
- Products, stock movements
- Sales, payments, expenses
- Customers, suppliers, purchases
- Profile events (analytics)
- Subscriptions, audit logs
- RLS policies
- Aggregation RPC functions

## Internationalization

Supports 3 languages:
- English (en)
- French (fr)
- Kinyarwanda (rw)

Add translations in `src/i18n/locales/`.

## Theming

- Light/Dark/System modes
- Custom brand colors (purple/navy)
- CSS variables for dynamic theming
- Tailwind dark mode class strategy

## Workspace Modes

### Simple Mode
Plain language for non-technical users:
- "Money Received" instead of "Revenue"
- "What You Sold" instead of "Sales"
- "Who Owes You" instead of "Accounts Receivable"

### Professional Mode
Standard business terminology:
- Revenue, Expenses, Inventory
- Accounts Receivable/Payable
- Advanced filters & reports

## Deployment

Full step-by-step guide: **[DEPLOY.md](./DEPLOY.md)** (Supabase setup, Vercel
deploy, environment variables, `.rw` domain DNS, and the post-deploy checklist).

### Quick version
```bash
npm run build      # tsc -b && vite build  →  dist/
```
1. Connect the GitHub repository to **Vercel** (framework: Vite — `vercel.json` already sets the build command, output directory and the SPA rewrite).
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in Vercel's Environment Variables.
3. Supabase: run `supabase-schema.sql`, set Site URL + Redirect URLs, enable email confirmation.
4. Add your `.rw` domain in Vercel and copy the DNS records it shows into your registrar.

### Supabase Setup
1. Create a new project
2. Open the SQL Editor and run the full `supabase-schema.sql` once
3. Configure Auth: set the Site URL and redirect URLs, then decide whether email confirmation is required
4. Confirm the `business-logos` storage bucket and its policies were created by the SQL
5. Add the Supabase URL and publishable key to `.env` (locally) or to your host's environment variables (production)

## Scripts

```bash
npm run dev        # Start dev server
npm run build      # Build for production
npm run preview    # Preview production build
npm run lint       # Run ESLint
npm run typecheck  # TypeScript type checking
```

## Contributing

1. Fork the repository
2. Create feature branch
3. Make changes
4. Run lint & typecheck
5. Submit PR

## License

Proprietary - Kora Business

## Support

- Documentation: `/docs`
- Issues: GitHub Issues
- Email: support@korabusiness.rw
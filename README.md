# ChatSaaS

A SaaS chat app with Stripe subscription billing and real-time messaging. Users sign up, pick a plan, and get access to a global chat room — Free users can read, Pro users can send.

**Live URL:** https://chatsaas-production.up.railway.app

---

## Features

| Feature | Free Plan | Pro Plan |
|---|---|---|
| View last 50 messages | ✓ | ✓ |
| Real-time message receiving | ✓ | ✓ |
| Send messages | ✗ | ✓ |
| Typing indicators | ✗ | ✓ |
| Online user presence | ✗ | ✓ |

**Bonus features completed:**
- Typing indicator (`User is typing...`)
- Online user count in chat header
- Toast notifications for new messages when tab is not focused
- Rate limiting on the chat endpoint (20 messages/min per user)
- Dark mode (default design)

---

## Architecture

```
┌─────────────────────────────────────────────────────┐
│                    Next.js 14                        │
│                                                     │
│  ┌──────────────┐  ┌──────────────────────────────┐ │
│  │  App Router  │  │       API Routes              │ │
│  │  (RSC + CC)  │  │  /api/auth  /api/messages     │ │
│  │              │  │  /api/stripe/...              │ │
│  └──────────────┘  └──────────────────────────────┘ │
└───────────────────────────┬─────────────────────────┘
                            │
          ┌─────────────────┼─────────────────┐
          │                 │                 │
   ┌──────▼──────┐  ┌───────▼──────┐  ┌──────▼──────┐
   │  Supabase   │  │   Supabase   │  │   Stripe    │
   │  Postgres   │  │   Realtime   │  │  Checkout + │
   │  (via       │  │  (WebSocket  │  │   Webhooks  │
   │  Prisma 5)  │  │  broadcast)  │  │             │
   └─────────────┘  └──────────────┘  └─────────────┘
```

### Why these choices?

**Database: Supabase (PostgreSQL)**
I went with Supabase because it gives you Postgres and a real-time layer in the same platform. That meant I didn't need to spin up a separate WebSocket server — Supabase Realtime handles all of that. Prisma sits on top for type-safe queries and migrations, which keeps the DB code clean and easy to change.

**Real-time: Supabase Realtime**
Supabase Realtime's broadcast channels are a good fit here. Typing indicators, presence count, and live messages all run through the same WebSocket connection without any extra infrastructure.

**Auth: NextAuth.js**
JWT sessions with bcrypt password hashing. Middleware protects routes and redirects unauthenticated users. Subscription status is validated server-side on every relevant API call — not just on the client.

**Payments: Stripe**
Checkout sessions are created entirely on the backend. Webhook signature verification happens before any DB writes. Users cancel via the Stripe Billing Portal, which handles edge cases (prorations, failed payments) without me having to build that logic myself.

---

## Local Setup

### Prerequisites
- Node.js 18+
- A [Supabase](https://supabase.com) account (free tier is fine)
- A [Stripe](https://stripe.com) account in test mode
- [Stripe CLI](https://stripe.com/docs/stripe-cli) for local webhook forwarding

### 1. Clone & install

```bash
git clone https://github.com/YOUR_USERNAME/chatsaas.git
cd chatsaas
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env.local
```

Fill in `.env.local` — see the table below for what each variable does.

### 3. Set up Supabase

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to **Settings → Database → Connection string**
3. Select **Session pooler** (port 5432, IPv4-compatible)
4. Use that connection string for both `DATABASE_URL` and `DIRECT_URL`
5. Go to **Settings → API** and copy your `anon` key and project URL

### 4. Push the database schema

```bash
npx prisma db push
```

### 5. Set up Stripe

1. Create a product at [dashboard.stripe.com/test/products/create](https://dashboard.stripe.com/test/products/create)
   - Name: `Pro Plan`, Price: `$9.00/month (recurring)`
2. Copy the `price_...` ID and set it as `STRIPE_PRO_PRICE_ID`
3. Copy your secret and publishable keys from the Stripe dashboard

### 6. Forward webhooks locally

```bash
stripe login
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

Copy the `whsec_...` secret printed in the terminal and set it as `STRIPE_WEBHOOK_SECRET`.

### 7. Start the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Environment Variables

| Variable | Description |
|---|---|
| `NEXTAUTH_SECRET` | Random secret — `openssl rand -base64 32` |
| `NEXTAUTH_URL` | App base URL (`http://localhost:3000` locally) |
| `DATABASE_URL` | Supabase session pooler URL (port 6543, with `?pgbouncer=true`) |
| `DIRECT_URL` | Supabase session pooler URL (port 5432, no pgbouncer flag) |
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anonymous public key |
| `STRIPE_SECRET_KEY` | Stripe secret key (`sk_test_...`) |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Stripe publishable key (`pk_test_...`) |
| `STRIPE_WEBHOOK_SECRET` | Webhook signing secret (`whsec_...`) |
| `STRIPE_PRO_PRICE_ID` | Price ID for the Pro plan (`price_...`) |

---

## Stripe Test Cards

| Card Number | Scenario |
|---|---|
| `4242 4242 4242 4242` | Successful payment |
| `4000 0000 0000 9995` | Card declined |
| `4000 0025 0000 3155` | 3D Secure required |

Use any future expiry date and any 3-digit CVC.

---

## Project Structure

```
chatsaas/
├── app/
│   ├── (auth)/          # Login & Register pages
│   ├── (protected)/     # Dashboard, Chat, Upgrade (auth-gated)
│   └── api/
│       ├── auth/        # NextAuth + register endpoint
│       ├── messages/    # GET last 50, POST new message
│       ├── stripe/      # Checkout session, portal, webhook
│       └── user/        # Subscription status endpoint
├── components/
│   ├── chat/            # ChatRoom, MessageBubble, MessageInput
│   └── layout/          # Sidebar
├── lib/
│   ├── auth.ts          # NextAuth config
│   ├── prisma.ts        # Prisma client singleton
│   ├── supabase.ts      # Supabase client (Realtime)
│   └── rateLimit.ts     # In-memory rate limiter
└── prisma/
    └── schema.prisma    # User, Subscription, Message models
```

---

## Deployment (Railway)

1. Push to GitHub
2. Create a new project at [railway.app](https://railway.app) and connect the repo
3. Add all environment variables from the table above
4. Set `NEXTAUTH_URL` to your Railway deployment URL
5. Create a **production Stripe webhook** pointing to `https://your-app.up.railway.app/api/stripe/webhook`
   - Events: `checkout.session.completed`, `invoice.payment_succeeded`, `customer.subscription.deleted`
6. Copy the webhook signing secret into `STRIPE_WEBHOOK_SECRET` in Railway

---

## Known Limitations & Things I'd Improve

- **Rate limiter is in-memory** — works fine on a single server but won't be shared across multiple instances. If this were scaling horizontally, I'd swap it for Redis (Upstash would work well here).

- **No unit/integration tests** — I ran out of time for this. I'd add Jest + Supertest for the API routes and React Testing Library for the key components.

- **Single chat room only** — the schema could easily support multiple rooms with a `roomId` on `Message`, but the UI only exposes `#global` for now.

---

## AI Tools Used

I used Claude (Anthropic) throughout the project for:
- Scaffolding boilerplate and generating component structure
- Debugging Prisma 5 compatibility issues
- Working through Supabase IPv6/pooler connectivity problems on my dev machine
- Sorting out Stripe v17 breaking changes in the webhook handler

Architecture decisions, feature scope, and code review were all done by me.

# خدماتي (Khadamati)

## Overview
A comprehensive Arabic RTL local services marketplace app with 4 user roles, built with Expo Router, React Native, and a PostgreSQL backend with real authentication.

## Architecture
- **Frontend**: Expo Router (file-based routing), React Native, Cairo Google Font
- **Backend**: Express.js on port 5000 with JWT authentication
- **Database**: PostgreSQL (Drizzle ORM)
- **Auth**: JWT tokens stored in AsyncStorage; Replit Auth via browser OAuth flow (`@replit/repl-auth`)
- **State**: React Context (AuthContext + AppContext) + React Query for server state
- **Language**: TypeScript throughout

## App Structure
```
app/
  index.tsx                # Redirect → /(auth)/login
  _layout.tsx              # Root layout: QueryClient → Auth → App providers
  (auth)/                  # Auth screens
    login.tsx              # Email + password login
    register.tsx           # Registration with role picker
  (customer)/              # Customer tabs (Home, Orders, Map, Cart, Profile)
    index.tsx              # Home: categories & store browsing
    orders.tsx             # Order history with "تتبع المندوب" button
    map.tsx                # Stores map: Mapbox pins with category filter
    cart.tsx               # Cart + Mapbox location picker
    track.tsx              # Real-time driver tracking on Mapbox map
    profile.tsx            # Edit name/phone + last 5 orders + logout
  (store)/                 # Store owner tabs
    index.tsx              # Order management (accept/reject/prepare)
    products.tsx           # Product CRUD
    stats.tsx              # Revenue analytics
    profile.tsx            # Edit store info + toggle is_open
  (driver)/                # Driver tabs
    map.tsx                # Live map: accept orders → route to restaurant → route to customer
    history.tsx            # Completed deliveries
    profile.tsx            # Edit name/phone + vehicle info
  (admin)/                 # Admin tabs (Dashboard, Users, Stores, Orders, Profile)
    index.tsx              # KPI dashboard
    users.tsx              # Block/unblock users + add driver
    stores.tsx             # Manage stores + products
    orders.tsx             # All orders + cancel
    profile.tsx            # Admin stats + logout
  store/[id].tsx           # Store detail with animated hero banner
  category/[id].tsx        # Category filtered store list

context/
  AuthContext.tsx           # JWT auth: login, register, logout, updateProfile
  AppContext.tsx            # Cart, orders, stores, products via React Query

server/
  index.ts                 # Express server setup
  routes.ts                # All API endpoints
  storage.ts               # Database operations (Drizzle ORM)
  db.ts                    # Drizzle + pg pool connection

shared/schema.ts           # Drizzle schema: users, stores, products, orders, driver_locations
```

## Database Schema
- **users**: id, name, email, phone, password (bcrypt), role, status (active/blocked), storeId
- **stores**: id, nameAr, nameEn, category, address, lat, lng, rating, deliveryTime, deliveryFee, isOpen, ownerId
- **products**: id, nameAr, nameEn, price, description, category, storeId, available
- **orders**: id, customerId, storeId, storeName, total, status, address, driverId, items (jsonb)
- **driver_locations**: driverId, lat, lng, updatedAt

## API Endpoints
- POST /api/auth/register — Register with name, email, phone, password, role
- POST /api/auth/login — Login → JWT token + user
- GET /api/auth/me — Verify token, return user
- GET/POST/PUT /api/stores — Store CRUD
- GET/POST/PUT/DELETE /api/products — Product CRUD
- GET/POST /api/orders — List/create orders
- PUT /api/orders/:id/status — Update order status
- PUT /api/orders/:id/cancel — Cancel order
- GET/PUT /api/users — Admin user management
- PUT /api/users/:id/block|unblock — Block/unblock user
- POST /api/driver/location — Driver posts GPS coords
- GET /api/driver/location/:orderId — Customer gets driver location
- GET /api/stats — Admin dashboard stats

## Default Admin Account
- Email: admin@khadamati.iq
- Password: admin123

## Color Palette
- Primary: `#0EA5E9` (Sky Blue)
- Dark: `#0C4A6E` (Deep Sky)
- Orange: `#FF6B35` (Store owner)
- Warning: `#F59E0B` (Driver)
- Purple: `#7C3AED` (Admin)

## Currency
- Iraqi Dinar (د.ع) throughout the app
- Store locations use Baghdad, Iraq coordinates

## Key Features
- Real authentication with JWT (30-day tokens)
- 4 Roles: Customer, Store Owner, Driver, Admin
- Full RTL Arabic UI throughout
- Real-time driver tracking: driver posts GPS → customer polls and sees moving pin
- Two-phase delivery: driver → restaurant → customer with live Mapbox routing
- Admin: block/unblock users, add stores/products/drivers, cancel orders
- Cart with Mapbox location picker
- Order lifecycle: pending → accepted → preparing → out_for_delivery → delivered
- Profile screens for all roles with backend save
- Seeded with 10 stores and 15 products

## Workflows
- `Start Backend`: npm run server:dev (port 5000)
- `Start Frontend`: npm run expo:dev (port 8081)

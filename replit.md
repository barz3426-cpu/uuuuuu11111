# خدماتي (Khadamati)

## Overview
A comprehensive local services marketplace app with 4 user roles, built with Expo Router and React Native.

## Architecture
- **Frontend**: Expo Router (file-based routing), React Native, Cairo Google Font
- **Backend**: Express.js on port 5000
- **State**: React Context (AppContext) + AsyncStorage for persistence
- **Language**: TypeScript throughout

## App Structure
```
app/
  index.tsx                # Role selection screen (landing)
  _layout.tsx              # Root layout with providers
  (customer)/              # Customer tabs (Home, Orders, Cart, Profile)
    _layout.tsx
    index.tsx              # Home with categories & store browsing
    orders.tsx             # Order history with tracking status
    cart.tsx               # Cart management & order placement
    profile.tsx            # User profile & settings
  (store)/                 # Store owner tabs (Orders, Products, Stats)
    _layout.tsx
    index.tsx              # Order management (accept/reject)
    products.tsx           # Product CRUD
    stats.tsx              # Revenue & analytics
  (driver)/                # Driver tabs (Active Orders, History)
    _layout.tsx
    index.tsx              # Active deliveries with status updates
    history.tsx            # Completed deliveries & earnings
  (admin)/                 # Admin tabs (Dashboard, Users, Categories)
    _layout.tsx
    index.tsx              # System dashboard & KPIs
    users.tsx              # User management
    categories.tsx         # Category management
  store/[id].tsx           # Store detail & product listing (with images)
  category/[id].tsx        # Category page filtered by type (with images)

context/AppContext.tsx      # Global state: roles, cart, orders, stores, products
constants/colors.ts         # Color system (teal/navy theme)
assets/images/             # AI-generated store & product images (18 PNG files)
```

## Color Palette
- Primary: `#00B4A6` (Teal)
- Dark: `#0B1929` (Navy)
- Surface: `#FFFFFF` / `#F4F6FA`
- Accent: `#FF6B35` (Orange) for store owner
- Warning: `#F59E0B` for driver
- Purple: `#7C3AED` for admin

## Font
- Cairo (Arabic-optimized Google Font): Cairo_400Regular, Cairo_600SemiBold, Cairo_700Bold

## Key Features
- **4 Roles**: Customer, Store Owner, Driver, Admin
- **Full RTL Arabic UI** throughout
- **Order Lifecycle**: pending → accepted → preparing → out_for_delivery → delivered
- **Cart System**: Add/remove items, adjust quantities, place orders
- **Location Picker**: GPS auto-detect via expo-location with reverse geocoding
- **Payment Methods**: Cash, Bank Card, STC Pay selection in cart
- **AI Images**: 18 AI-generated images for 8 store categories + 10 product types
- **Store Management**: Accept/reject orders, manage products, view stats
- **Driver App**: Pick up & deliver orders, track earnings
- **Admin Panel**: KPIs, user management, category control
- **Animations**: Reanimated 2 spring animations on interactions
- **Liquid Glass**: NativeTabs with liquid glass on iOS 26+
- **Demo Data**: 20 stores across 8 categories, 45+ products with Arabic content

## Workflows
- `Start Backend`: `npm run server:dev` (port 5000)
- `Start Frontend`: `npm run expo:dev` (port 8081)

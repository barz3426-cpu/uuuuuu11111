"use no memo";
import React, { createContext, useContext, useState, useMemo, ReactNode } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest, getAuthToken } from '@/lib/query-client';

export type UserRole = 'customer' | 'store' | 'driver' | 'admin' | null;

export type OrderStatus =
  | 'pending' | 'accepted' | 'preparing'
  | 'out_for_delivery' | 'delivered' | 'rejected' | 'cancelled';

export interface Product {
  id: string;
  name: string;
  nameAr: string;
  price: number;
  description: string;
  category: string;
  storeId: string;
  available: boolean;
  image?: any;
}

export interface Store {
  id: string;
  name: string;
  nameAr: string;
  category: string;
  rating: number;
  deliveryTime: string;
  deliveryFee: number;
  image?: any;
  ownerId?: string;
  isOpen: boolean;
  address: string;
  lat?: number;
  lng?: number;
}

export interface CartItem {
  product: Product;
  quantity: number;
  storeId: string;
}

export interface Order {
  id: string;
  customerId: string;
  storeId: string;
  storeName: string;
  items: CartItem[];
  total: number;
  status: OrderStatus;
  address: string;
  createdAt: string;
  driverId?: string;
  note?: string;
}

export interface PickedLocation {
  lat: number;
  lng: number;
  address: string;
}

export interface DriverLocation {
  lat: number;
  lng: number;
}

interface AppContextValue {
  cart: CartItem[];
  addToCart: (item: CartItem) => void;
  removeFromCart: (productId: string) => void;
  updateCartQty: (productId: string, qty: number) => void;
  clearCart: () => void;
  cartTotal: number;
  cartCount: number;
  orders: Order[];
  placeOrder: (order: Omit<Order, 'id' | 'createdAt'>) => Promise<void>;
  updateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  cancelOrder: (orderId: string) => Promise<void>;
  refetchOrders: () => void;
  stores: Store[];
  products: Product[];
  refetchStores: () => void;
  refetchProducts: () => void;
  pickedLocation: PickedLocation | null;
  setPickedLocation: (loc: PickedLocation | null) => void;
  driverLocation: DriverLocation | null;
  setDriverLocation: (loc: DriverLocation | null) => void;
  isDataLoading: boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

// Static store images fallback
const IMG = {
  s_restaurants: require('../assets/images/store_restaurants.png'),
  s_grocery: require('../assets/images/store_grocery.png'),
  s_maintenance: require('../assets/images/store_maintenance.png'),
  s_cars: require('../assets/images/store_cars.png'),
  s_gold: require('../assets/images/store_gold.png'),
  s_hotels: require('../assets/images/store_hotels.png'),
  s_animals: require('../assets/images/store_animals.png'),
  s_engineering: require('../assets/images/store_engineering.png'),
};

// Static fallback product images
const PRODUCT_IMG: Record<string, any> = {
  restaurants: require('../assets/images/prod_kabsa.png'),
  grocery: require('../assets/images/prod_milk.png'),
  gold: require('../assets/images/prod_gold_ring.png'),
  hotels: require('../assets/images/prod_hotel_room.png'),
  animals: require('../assets/images/prod_pet_food.png'),
  cars: require('../assets/images/prod_car_service.png'),
};

function normalizeStore(s: any): Store {
  const rawLat = s.lat ?? s.latitude;
  const rawLng = s.lng ?? s.longitude;
  return {
    id: s.id,
    name: s.nameEn || s.name_en || s.name || '',
    nameAr: s.nameAr || s.name_ar || s.name || '',
    category: s.category || 'restaurants',
    rating: parseFloat(s.rating) || 4.5,
    deliveryTime: s.deliveryTime || s.delivery_time || '30-45',
    deliveryFee: parseFloat(s.deliveryFee ?? s.delivery_fee ?? 5),
    isOpen: s.isOpen ?? s.is_open ?? true,
    address: s.address || '',
    ownerId: s.ownerId || s.owner_id,
    image: IMG[`s_${s.category}` as keyof typeof IMG] || IMG.s_restaurants,
    lat: rawLat != null ? parseFloat(rawLat) : undefined,
    lng: rawLng != null ? parseFloat(rawLng) : undefined,
  };
}

function normalizeProduct(p: any): Product {
  return {
    id: p.id,
    name: p.nameEn || p.name_en || p.nameAr || p.name_ar || '',
    nameAr: p.nameAr || p.name_ar || '',
    price: parseFloat(p.price) || 0,
    description: p.description || '',
    category: p.category || '',
    storeId: p.storeId || p.store_id || '',
    available: p.available ?? true,
    image: PRODUCT_IMG[p.category] || PRODUCT_IMG.restaurants,
  };
}

function normalizeOrder(o: any): Order {
  return {
    id: o.id,
    customerId: o.customerId || o.customer_id || '',
    storeId: o.storeId || o.store_id || '',
    storeName: o.storeName || o.store_name || '',
    items: Array.isArray(o.items) ? o.items : (typeof o.items === 'string' ? JSON.parse(o.items) : []),
    total: parseFloat(o.total) || 0,
    status: o.status || 'pending',
    address: o.address || '',
    createdAt: o.createdAt || o.created_at || new Date().toISOString(),
    driverId: o.driverId || o.driver_id,
    note: o.note,
  };
}

export function AppProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [pickedLocation, setPickedLocation] = useState<PickedLocation | null>(null);
  const [driverLocation, setDriverLocation] = useState<DriverLocation | null>(null);

  const storesQuery = useQuery<Store[]>({
    queryKey: ['/api/stores'],
    select: (data: any) => Array.isArray(data) ? data.map(normalizeStore) : [],
  });

  const productsQuery = useQuery<Product[]>({
    queryKey: ['/api/products'],
    select: (data: any) => Array.isArray(data) ? data.map(normalizeProduct) : [],
  });

  const ordersQuery = useQuery<Order[]>({
    queryKey: ['/api/orders'],
    enabled: !!getAuthToken(),
    select: (data: any) => Array.isArray(data) ? data.map(normalizeOrder) : [],
  });

  const placeOrderMutation = useMutation({
    mutationFn: async (order: Omit<Order, 'id' | 'createdAt'>) => {
      const res = await apiRequest('POST', '/api/orders', order);
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['/api/orders'] }),
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ orderId, status }: { orderId: string; status: OrderStatus }) => {
      const res = await apiRequest('PUT', `/api/orders/${orderId}/status`, { status });
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['/api/orders'] }),
  });

  const cancelOrderMutation = useMutation({
    mutationFn: async (orderId: string) => {
      const res = await apiRequest('PUT', `/api/orders/${orderId}/cancel`);
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['/api/orders'] }),
  });

  const cartTotal = useMemo(
    () => cart.reduce((s, c) => s + c.product.price * c.quantity, 0),
    [cart],
  );
  const cartCount = useMemo(
    () => cart.reduce((s, c) => s + c.quantity, 0),
    [cart],
  );

  function addToCart(item: CartItem) {
    setCart(prev => {
      const ex = prev.find(c => c.product.id === item.product.id);
      if (ex) return prev.map(c => c.product.id === item.product.id ? { ...c, quantity: c.quantity + 1 } : c);
      return [...prev, item];
    });
  }

  function removeFromCart(productId: string) {
    setCart(prev => prev.filter(c => c.product.id !== productId));
  }

  function updateCartQty(productId: string, qty: number) {
    if (qty <= 0) { removeFromCart(productId); return; }
    setCart(prev => prev.map(c => c.product.id === productId ? { ...c, quantity: qty } : c));
  }

  function clearCart() { setCart([]); }

  async function placeOrder(order: Omit<Order, 'id' | 'createdAt'>) {
    await placeOrderMutation.mutateAsync(order);
    clearCart();
  }

  async function updateOrderStatus(orderId: string, status: OrderStatus) {
    await updateStatusMutation.mutateAsync({ orderId, status });
  }

  async function cancelOrder(orderId: string) {
    await cancelOrderMutation.mutateAsync(orderId);
  }

  const value: AppContextValue = {
    cart, addToCart, removeFromCart, updateCartQty, clearCart,
    cartTotal, cartCount,
    orders: ordersQuery.data ?? [],
    placeOrder,
    updateOrderStatus,
    cancelOrder,
    refetchOrders: () => qc.invalidateQueries({ queryKey: ['/api/orders'] }),
    stores: storesQuery.data ?? [],
    products: productsQuery.data ?? [],
    refetchStores: () => qc.invalidateQueries({ queryKey: ['/api/stores'] }),
    refetchProducts: () => qc.invalidateQueries({ queryKey: ['/api/products'] }),
    pickedLocation, setPickedLocation,
    driverLocation, setDriverLocation,
    isDataLoading: storesQuery.isLoading,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}

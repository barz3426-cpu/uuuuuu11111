import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type UserRole = 'customer' | 'store' | 'driver' | 'admin' | null;

export type OrderStatus = 'pending' | 'accepted' | 'preparing' | 'out_for_delivery' | 'delivered' | 'rejected';

export interface Product {
  id: string;
  name: string;
  nameAr: string;
  price: number;
  description: string;
  category: string;
  storeId: string;
  available: boolean;
  image?: string;
}

export interface Store {
  id: string;
  name: string;
  nameAr: string;
  category: string;
  rating: number;
  deliveryTime: string;
  deliveryFee: number;
  image?: string;
  ownerId?: string;
  isOpen: boolean;
  address: string;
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

interface AppContextValue {
  role: UserRole;
  setRole: (role: UserRole) => void;
  cart: CartItem[];
  addToCart: (item: CartItem) => void;
  removeFromCart: (productId: string) => void;
  updateCartQty: (productId: string, qty: number) => void;
  clearCart: () => void;
  cartTotal: number;
  cartCount: number;
  orders: Order[];
  placeOrder: (order: Omit<Order, 'id' | 'createdAt'>) => void;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  stores: Store[];
  products: Product[];
}

const AppContext = createContext<AppContextValue | null>(null);

const INITIAL_STORES: Store[] = [
  { id: 's1', name: 'Al Barakah Restaurant', nameAr: 'مطعم البركة', category: 'restaurants', rating: 4.8, deliveryTime: '25-35', deliveryFee: 5, isOpen: true, address: 'شارع الملك فهد، الرياض' },
  { id: 's2', name: 'Fresh Market', nameAr: 'السوق الطازج', category: 'grocery', rating: 4.6, deliveryTime: '30-45', deliveryFee: 3, isOpen: true, address: 'حي النزهة، الرياض' },
  { id: 's3', name: 'Quick Fix Maintenance', nameAr: 'صيانة سريعة', category: 'maintenance', rating: 4.5, deliveryTime: '60-90', deliveryFee: 0, isOpen: true, address: 'حي العليا، الرياض' },
  { id: 's4', name: 'Golden Jewelry', nameAr: 'مجوهرات الذهب', category: 'gold', rating: 4.9, deliveryTime: '45-60', deliveryFee: 10, isOpen: true, address: 'سوق الذهب، الرياض' },
  { id: 's5', name: 'City Hotel', nameAr: 'فندق المدينة', category: 'hotels', rating: 4.7, deliveryTime: '10-15', deliveryFee: 0, isOpen: true, address: 'وسط المدينة، الرياض' },
  { id: 's6', name: 'Auto Care', nameAr: 'رعاية السيارات', category: 'cars', rating: 4.4, deliveryTime: '40-60', deliveryFee: 15, isOpen: false, address: 'طريق الملك عبدالله، الرياض' },
  { id: 's7', name: 'Pets World', nameAr: 'عالم الحيوانات', category: 'animals', rating: 4.6, deliveryTime: '35-50', deliveryFee: 5, isOpen: true, address: 'حي الروضة، الرياض' },
  { id: 's8', name: 'Engineering Pro', nameAr: 'هندسة احترافية', category: 'engineering', rating: 4.7, deliveryTime: '120+', deliveryFee: 0, isOpen: true, address: 'حي الملقا، الرياض' },
];

const INITIAL_PRODUCTS: Product[] = [
  { id: 'p1', name: 'Kabsa', nameAr: 'كبسة دجاج', price: 45, description: 'كبسة دجاج بالأرز البسمتي', category: 'restaurants', storeId: 's1', available: true },
  { id: 'p2', name: 'Mandi', nameAr: 'مندي لحم', price: 65, description: 'مندي لحم أصيل', category: 'restaurants', storeId: 's1', available: true },
  { id: 'p3', name: 'Fresh Milk', nameAr: 'حليب طازج', price: 12, description: 'حليب طازج كامل الدسم', category: 'grocery', storeId: 's2', available: true },
  { id: 'p4', name: 'Tomatoes', nameAr: 'طماطم', price: 8, description: 'طماطم طازجة محلية', category: 'grocery', storeId: 's2', available: true },
  { id: 'p5', name: 'AC Service', nameAr: 'صيانة مكيف', price: 150, description: 'فحص وصيانة مكيف هواء', category: 'maintenance', storeId: 's3', available: true },
  { id: 'p6', name: 'Plumbing Fix', nameAr: 'إصلاح سباكة', price: 120, description: 'إصلاح تسربات وسباكة', category: 'maintenance', storeId: 's3', available: true },
  { id: 'p7', name: 'Gold Ring 18K', nameAr: 'خاتم ذهب 18 قيراط', price: 850, description: 'خاتم ذهب أصلي 18 قيراط', category: 'gold', storeId: 's4', available: true },
  { id: 'p8', name: 'Room Night', nameAr: 'ليلة فندقية', price: 350, description: 'غرفة مزدوجة لليلة واحدة', category: 'hotels', storeId: 's5', available: true },
  { id: 'p9', name: 'Oil Change', nameAr: 'تغيير زيت', price: 90, description: 'تغيير زيت محرك شامل', category: 'cars', storeId: 's6', available: true },
  { id: 'p10', name: 'Dog Food', nameAr: 'طعام كلاب', price: 55, description: 'طعام كلاب فاخر', category: 'animals', storeId: 's7', available: true },
];

export function AppProvider({ children }: { children: ReactNode }) {
  const [role, setRoleState] = useState<UserRole>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [stores] = useState<Store[]>(INITIAL_STORES);
  const [products] = useState<Product[]>(INITIAL_PRODUCTS);

  useEffect(() => {
    (async () => {
      try {
        const savedRole = await AsyncStorage.getItem('userRole');
        const savedOrders = await AsyncStorage.getItem('orders');
        if (savedRole) setRoleState(savedRole as UserRole);
        if (savedOrders) setOrders(JSON.parse(savedOrders));
      } catch {}
    })();
  }, []);

  const setRole = async (r: UserRole) => {
    setRoleState(r);
    if (r) await AsyncStorage.setItem('userRole', r);
    else await AsyncStorage.removeItem('userRole');
  };

  const addToCart = (item: CartItem) => {
    setCart(prev => {
      const existing = prev.find(c => c.product.id === item.product.id);
      if (existing) {
        return prev.map(c => c.product.id === item.product.id ? { ...c, quantity: c.quantity + 1 } : c);
      }
      return [...prev, item];
    });
  };

  const removeFromCart = (productId: string) => {
    setCart(prev => prev.filter(c => c.product.id !== productId));
  };

  const updateCartQty = (productId: string, qty: number) => {
    if (qty <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart(prev => prev.map(c => c.product.id === productId ? { ...c, quantity: qty } : c));
  };

  const clearCart = () => setCart([]);

  const placeOrder = async (order: Omit<Order, 'id' | 'createdAt'>) => {
    const newOrder: Order = {
      ...order,
      id: `ord_${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    const updated = [newOrder, ...orders];
    setOrders(updated);
    await AsyncStorage.setItem('orders', JSON.stringify(updated));
    clearCart();
  };

  const updateOrderStatus = async (orderId: string, status: OrderStatus) => {
    const updated = orders.map(o => o.id === orderId ? { ...o, status } : o);
    setOrders(updated);
    await AsyncStorage.setItem('orders', JSON.stringify(updated));
  };

  const cartTotal = useMemo(() => cart.reduce((sum, c) => sum + c.product.price * c.quantity, 0), [cart]);
  const cartCount = useMemo(() => cart.reduce((sum, c) => sum + c.quantity, 0), [cart]);

  const value = useMemo(() => ({
    role, setRole,
    cart, addToCart, removeFromCart, updateCartQty, clearCart,
    cartTotal, cartCount,
    orders, placeOrder, updateOrderStatus,
    stores, products,
  }), [role, cart, orders, stores, products, cartTotal, cartCount]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}

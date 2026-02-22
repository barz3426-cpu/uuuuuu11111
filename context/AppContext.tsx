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
  pickedLocation: PickedLocation | null;
  setPickedLocation: (loc: PickedLocation | null) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const IMG = {
  // Store images by category
  s_restaurants: require('../assets/images/store_restaurants.png'),
  s_grocery: require('../assets/images/store_grocery.png'),
  s_maintenance: require('../assets/images/store_maintenance.png'),
  s_cars: require('../assets/images/store_cars.png'),
  s_gold: require('../assets/images/store_gold.png'),
  s_hotels: require('../assets/images/store_hotels.png'),
  s_animals: require('../assets/images/store_animals.png'),
  s_engineering: require('../assets/images/store_engineering.png'),
  // Product images
  p_kabsa: require('../assets/images/prod_kabsa.png'),
  p_mandi: require('../assets/images/prod_mandi.png'),
  p_shawarma: require('../assets/images/prod_shawarma.png'),
  p_pizza: require('../assets/images/prod_pizza.png'),
  p_milk: require('../assets/images/prod_milk.png'),
  p_vegetables: require('../assets/images/prod_vegetables.png'),
  p_gold_ring: require('../assets/images/prod_gold_ring.png'),
  p_hotel_room: require('../assets/images/prod_hotel_room.png'),
  p_pet_food: require('../assets/images/prod_pet_food.png'),
  p_car_service: require('../assets/images/prod_car_service.png'),
};

const INITIAL_STORES: Store[] = [
  // مطاعم
  { id: 's1', name: 'Al Barakah Restaurant', nameAr: 'مطعم البركة', category: 'restaurants', rating: 4.8, deliveryTime: '25-35', deliveryFee: 5, isOpen: true, address: 'شارع الملك فهد، الرياض', image: IMG.s_restaurants },
  { id: 's9', name: 'Al Najma Restaurant', nameAr: 'مطعم النجمة', category: 'restaurants', rating: 4.5, deliveryTime: '30-40', deliveryFee: 7, isOpen: true, address: 'حي العليا، الرياض', image: IMG.s_restaurants },
  { id: 's10', name: 'Shawarma House', nameAr: 'بيت الشاورما', category: 'restaurants', rating: 4.3, deliveryTime: '20-30', deliveryFee: 0, isOpen: true, address: 'طريق الدائري، الرياض', image: IMG.s_restaurants },
  { id: 's11', name: 'Pizza Palace', nameAr: 'قصر البيتزا', category: 'restaurants', rating: 4.7, deliveryTime: '35-45', deliveryFee: 8, isOpen: false, address: 'حي النزهة، الرياض', image: IMG.s_restaurants },
  // بقالة
  { id: 's2', name: 'Fresh Market', nameAr: 'السوق الطازج', category: 'grocery', rating: 4.6, deliveryTime: '30-45', deliveryFee: 3, isOpen: true, address: 'حي النزهة، الرياض', image: IMG.s_grocery },
  { id: 's12', name: 'Hyper Express', nameAr: 'هايبر إكسبريس', category: 'grocery', rating: 4.4, deliveryTime: '20-35', deliveryFee: 0, isOpen: true, address: 'حي الورود، الرياض', image: IMG.s_grocery },
  { id: 's13', name: 'Green Farm', nameAr: 'المزرعة الخضراء', category: 'grocery', rating: 4.8, deliveryTime: '40-55', deliveryFee: 5, isOpen: true, address: 'حي السليمانية، الرياض', image: IMG.s_grocery },
  // صيانة
  { id: 's3', name: 'Quick Fix Maintenance', nameAr: 'صيانة سريعة', category: 'maintenance', rating: 4.5, deliveryTime: '60-90', deliveryFee: 0, isOpen: true, address: 'حي العليا، الرياض', image: IMG.s_maintenance },
  { id: 's14', name: 'Home Fix Pro', nameAr: 'هوم فيكس برو', category: 'maintenance', rating: 4.6, deliveryTime: '45-75', deliveryFee: 0, isOpen: true, address: 'حي المرسلات، الرياض', image: IMG.s_maintenance },
  { id: 's15', name: 'Tech Repair', nameAr: 'تقني للإصلاح', category: 'maintenance', rating: 4.2, deliveryTime: '60-120', deliveryFee: 0, isOpen: false, address: 'طريق الملك عبدالعزيز، الرياض', image: IMG.s_maintenance },
  // سيارات
  { id: 's6', name: 'Auto Care', nameAr: 'رعاية السيارات', category: 'cars', rating: 4.4, deliveryTime: '40-60', deliveryFee: 15, isOpen: false, address: 'طريق الملك عبدالله، الرياض', image: IMG.s_cars },
  { id: 's16', name: 'Speed Auto', nameAr: 'سبيد أوتو', category: 'cars', rating: 4.7, deliveryTime: '30-50', deliveryFee: 20, isOpen: true, address: 'حي الصناعية، الرياض', image: IMG.s_cars },
  // ذهب
  { id: 's4', name: 'Golden Jewelry', nameAr: 'مجوهرات الذهب', category: 'gold', rating: 4.9, deliveryTime: '45-60', deliveryFee: 10, isOpen: true, address: 'سوق الذهب، الرياض', image: IMG.s_gold },
  { id: 's17', name: 'Al Masa Jewelry', nameAr: 'مجوهرات الماسة', category: 'gold', rating: 4.7, deliveryTime: '50-70', deliveryFee: 15, isOpen: true, address: 'البطحاء، الرياض', image: IMG.s_gold },
  // فنادق
  { id: 's5', name: 'City Hotel', nameAr: 'فندق المدينة', category: 'hotels', rating: 4.7, deliveryTime: '10-15', deliveryFee: 0, isOpen: true, address: 'وسط المدينة، الرياض', image: IMG.s_hotels },
  { id: 's18', name: 'Grand Palace Hotel', nameAr: 'فندق القصر الكبير', category: 'hotels', rating: 4.9, deliveryTime: '15-20', deliveryFee: 0, isOpen: true, address: 'حي الغدير، الرياض', image: IMG.s_hotels },
  // حيوانات
  { id: 's7', name: 'Pets World', nameAr: 'عالم الحيوانات', category: 'animals', rating: 4.6, deliveryTime: '35-50', deliveryFee: 5, isOpen: true, address: 'حي الروضة، الرياض', image: IMG.s_animals },
  { id: 's19', name: 'Animal Care Clinic', nameAr: 'عيادة رعاية الحيوانات', category: 'animals', rating: 4.8, deliveryTime: '25-40', deliveryFee: 0, isOpen: true, address: 'حي الربوة، الرياض', image: IMG.s_animals },
  // هندسة
  { id: 's8', name: 'Engineering Pro', nameAr: 'هندسة احترافية', category: 'engineering', rating: 4.7, deliveryTime: '120+', deliveryFee: 0, isOpen: true, address: 'حي الملقا، الرياض', image: IMG.s_engineering },
  { id: 's20', name: 'Build Expert', nameAr: 'خبراء البناء', category: 'engineering', rating: 4.5, deliveryTime: '120+', deliveryFee: 0, isOpen: false, address: 'طريق المدينة، الرياض', image: IMG.s_engineering },
];

const INITIAL_PRODUCTS: Product[] = [
  // مطعم البركة s1
  { id: 'p1', name: 'Kabsa', nameAr: 'كبسة دجاج', price: 45, description: 'كبسة دجاج بالأرز البسمتي والبهارات الأصيلة', category: 'restaurants', storeId: 's1', available: true, image: IMG.p_kabsa },
  { id: 'p2', name: 'Mandi', nameAr: 'مندي لحم', price: 65, description: 'مندي لحم طازج بطريقة الطبخ التقليدية', category: 'restaurants', storeId: 's1', available: true, image: IMG.p_mandi },
  { id: 'p1b', name: 'Jareesh', nameAr: 'جريش بالدجاج', price: 38, description: 'جريش ناعم مع الدجاج المشوي', category: 'restaurants', storeId: 's1', available: true, image: IMG.p_kabsa },
  { id: 'p1c', name: 'Maraq', nameAr: 'مرق لحم', price: 25, description: 'مرق لحم ساخن مع التوابل', category: 'restaurants', storeId: 's1', available: false, image: IMG.p_mandi },
  // مطعم النجمة s9
  { id: 'p9a', name: 'Grilled Chicken', nameAr: 'دجاج مشوي', price: 42, description: 'دجاج مشوي بالطحينة والأعشاب', category: 'restaurants', storeId: 's9', available: true, image: IMG.p_kabsa },
  { id: 'p9b', name: 'Falafel Plate', nameAr: 'طبق فلافل', price: 18, description: 'فلافل مقرمشة مع صلصة الطحينة', category: 'restaurants', storeId: 's9', available: true, image: IMG.p_vegetables },
  { id: 'p9c', name: 'Mixed Grill', nameAr: 'مشاوي مشكلة', price: 85, description: 'تشكيلة مشاوي مع الخبز والمقبلات', category: 'restaurants', storeId: 's9', available: true, image: IMG.p_mandi },
  // بيت الشاورما s10
  { id: 'p10a', name: 'Chicken Shawarma', nameAr: 'شاورما دجاج', price: 22, description: 'شاورما دجاج بالثوم والمخللات', category: 'restaurants', storeId: 's10', available: true, image: IMG.p_shawarma },
  { id: 'p10b', name: 'Meat Shawarma', nameAr: 'شاورما لحم', price: 28, description: 'شاورما لحم مع الطحينة والبطاطا', category: 'restaurants', storeId: 's10', available: true, image: IMG.p_shawarma },
  { id: 'p10c', name: 'Shawarma Tray', nameAr: 'صينية شاورما', price: 65, description: 'صينية شاورما مشكلة للعائلة', category: 'restaurants', storeId: 's10', available: true, image: IMG.p_shawarma },
  // قصر البيتزا s11
  { id: 'p11a', name: 'Pepperoni Pizza', nameAr: 'بيتزا بيبروني', price: 55, description: 'بيتزا بيبروني مع جبنة موزاريلا', category: 'restaurants', storeId: 's11', available: true, image: IMG.p_pizza },
  { id: 'p11b', name: 'Margherita Pizza', nameAr: 'بيتزا مارغريتا', price: 45, description: 'بيتزا مارغريتا كلاسيكية', category: 'restaurants', storeId: 's11', available: false, image: IMG.p_pizza },
  // السوق الطازج s2
  { id: 'p3', name: 'Fresh Milk', nameAr: 'حليب طازج', price: 12, description: 'حليب طازج كامل الدسم من المزارع المحلية', category: 'grocery', storeId: 's2', available: true, image: IMG.p_milk },
  { id: 'p4', name: 'Tomatoes', nameAr: 'طماطم طازجة', price: 8, description: 'طماطم طازجة محلية عالية الجودة', category: 'grocery', storeId: 's2', available: true, image: IMG.p_vegetables },
  { id: 'p4b', name: 'Eggs Box', nameAr: 'بيض طازج', price: 18, description: 'كرتونة بيض طازج 30 حبة', category: 'grocery', storeId: 's2', available: true, image: IMG.p_milk },
  { id: 'p4c', name: 'Bread Pack', nameAr: 'خبز طازج', price: 6, description: 'خبز عربي طازج محلي', category: 'grocery', storeId: 's2', available: true, image: IMG.p_vegetables },
  // هايبر إكسبريس s12
  { id: 'p12a', name: 'Rice 5kg', nameAr: 'أرز بسمتي 5 كغ', price: 35, description: 'أرز بسمتي هندي فاخر', category: 'grocery', storeId: 's12', available: true, image: IMG.p_vegetables },
  { id: 'p12b', name: 'Cooking Oil', nameAr: 'زيت نباتي', price: 22, description: 'زيت نباتي للطهي 1.5 لتر', category: 'grocery', storeId: 's12', available: true, image: IMG.p_milk },
  { id: 'p12c', name: 'Sugar 2kg', nameAr: 'سكر ابيض 2 كغ', price: 14, description: 'سكر أبيض ناعم', category: 'grocery', storeId: 's12', available: true, image: IMG.p_milk },
  // المزرعة الخضراء s13
  { id: 'p13a', name: 'Cucumber Box', nameAr: 'خيار طازج', price: 10, description: 'خيار طازج من المزرعة مباشرة', category: 'grocery', storeId: 's13', available: true, image: IMG.p_vegetables },
  { id: 'p13b', name: 'Spinach', nameAr: 'سبانخ طازجة', price: 9, description: 'سبانخ عضوية طازجة', category: 'grocery', storeId: 's13', available: true, image: IMG.p_vegetables },
  // صيانة سريعة s3
  { id: 'p5', name: 'AC Service', nameAr: 'صيانة مكيف', price: 150, description: 'فحص وتنظيف وصيانة شاملة لمكيف الهواء', category: 'maintenance', storeId: 's3', available: true, image: IMG.p_car_service },
  { id: 'p6', name: 'Plumbing Fix', nameAr: 'إصلاح سباكة', price: 120, description: 'إصلاح تسربات المياه والسباكة المنزلية', category: 'maintenance', storeId: 's3', available: true, image: IMG.p_car_service },
  { id: 'p6b', name: 'Electrical Fix', nameAr: 'إصلاح كهرباء', price: 100, description: 'إصلاح الأعطال الكهربائية المنزلية', category: 'maintenance', storeId: 's3', available: true, image: IMG.p_car_service },
  // هوم فيكس برو s14
  { id: 'p14a', name: 'Painting Service', nameAr: 'خدمة دهانات', price: 300, description: 'دهان غرفة كاملة بأفضل المواد', category: 'maintenance', storeId: 's14', available: true, image: IMG.p_car_service },
  { id: 'p14b', name: 'Tiles Fix', nameAr: 'تركيب بلاط', price: 200, description: 'تركيب وإصلاح البلاط والسيراميك', category: 'maintenance', storeId: 's14', available: true, image: IMG.p_car_service },
  // رعاية السيارات s6
  { id: 'p8', name: 'Oil Change', nameAr: 'تغيير زيت المحرك', price: 90, description: 'تغيير زيت محرك كامل مع الفلتر', category: 'cars', storeId: 's6', available: true, image: IMG.p_car_service },
  { id: 'p8b', name: 'Tire Change', nameAr: 'تغيير إطارات', price: 60, description: 'تغيير وتوازن الإطارات', category: 'cars', storeId: 's6', available: false, image: IMG.p_car_service },
  // سبيد أوتو s16
  { id: 'p16a', name: 'Car Wash Premium', nameAr: 'غسيل سيارة بريميوم', price: 80, description: 'غسيل سيارة شامل مع التلميع', category: 'cars', storeId: 's16', available: true, image: IMG.p_car_service },
  { id: 'p16b', name: 'Battery Check', nameAr: 'فحص بطارية', price: 30, description: 'فحص وقياس البطارية والشارج', category: 'cars', storeId: 's16', available: true, image: IMG.p_car_service },
  // مجوهرات الذهب s4
  { id: 'p7', name: 'Gold Ring 18K', nameAr: 'خاتم ذهب 18 قيراط', price: 850, description: 'خاتم ذهب عيار 18 بتصميم أنيق', category: 'gold', storeId: 's4', available: true, image: IMG.p_gold_ring },
  { id: 'p7b', name: 'Gold Necklace', nameAr: 'عقد ذهب', price: 1200, description: 'عقد ذهب عيار 21 مع زخارف يدوية', category: 'gold', storeId: 's4', available: true, image: IMG.p_gold_ring },
  { id: 'p7c', name: 'Gold Bracelet', nameAr: 'أسورة ذهب', price: 650, description: 'أسورة ذهب عيار 18 خفيفة الوزن', category: 'gold', storeId: 's4', available: true, image: IMG.p_gold_ring },
  // مجوهرات الماسة s17
  { id: 'p17a', name: 'Diamond Ring', nameAr: 'خاتم الماسة', price: 3500, description: 'خاتم الماسة مع إطار ذهبي', category: 'gold', storeId: 's17', available: true, image: IMG.p_gold_ring },
  { id: 'p17b', name: 'Pearl Necklace', nameAr: 'عقد لؤلؤ', price: 450, description: 'عقد لؤلؤ طبيعي أصيل', category: 'gold', storeId: 's17', available: true, image: IMG.p_gold_ring },
  // فندق المدينة s5
  { id: 'p9', name: 'Standard Room', nameAr: 'غرفة قياسية', price: 350, description: 'غرفة مزدوجة مريحة مع إفطار', category: 'hotels', storeId: 's5', available: true, image: IMG.p_hotel_room },
  { id: 'p9x', name: 'Suite Room', nameAr: 'جناح فاخر', price: 650, description: 'جناح فاخر مع إطلالة المدينة', category: 'hotels', storeId: 's5', available: true, image: IMG.p_hotel_room },
  // فندق القصر الكبير s18
  { id: 'p18a', name: 'King Suite', nameAr: 'جناح ملكي', price: 1200, description: 'جناح ملكي مع خدمات VIP', category: 'hotels', storeId: 's18', available: true, image: IMG.p_hotel_room },
  { id: 'p18b', name: 'Double Room', nameAr: 'غرفة مزدوجة', price: 480, description: 'غرفة مزدوجة مع إفطار شامل', category: 'hotels', storeId: 's18', available: true, image: IMG.p_hotel_room },
  // عالم الحيوانات s7
  { id: 'p10', name: 'Dog Food', nameAr: 'طعام كلاب فاخر', price: 55, description: 'طعام كلاب فاخر متوازن غذائياً', category: 'animals', storeId: 's7', available: true, image: IMG.p_pet_food },
  { id: 'p10b2', name: 'Cat Food', nameAr: 'طعام قطط', price: 42, description: 'طعام قطط بروتيني متنوع', category: 'animals', storeId: 's7', available: true, image: IMG.p_pet_food },
  { id: 'p10c2', name: 'Pet Grooming', nameAr: 'تجميل حيوانات أليفة', price: 80, description: 'خدمة تجميل واستحمام للحيوانات', category: 'animals', storeId: 's7', available: true, image: IMG.p_pet_food },
  // عيادة رعاية الحيوانات s19
  { id: 'p19a', name: 'Vet Checkup', nameAr: 'كشف بيطري', price: 120, description: 'كشف بيطري شامل مع التطعيمات', category: 'animals', storeId: 's19', available: true, image: IMG.p_pet_food },
  { id: 'p19b', name: 'Vaccination Pack', nameAr: 'باقة تطعيمات', price: 200, description: 'باقة تطعيمات سنوية متكاملة', category: 'animals', storeId: 's19', available: true, image: IMG.p_pet_food },
  // هندسة احترافية s8
  { id: 'p8e', name: 'Building Plan', nameAr: 'مخطط بناء', price: 2500, description: 'مخطط هندسي معماري احترافي', category: 'engineering', storeId: 's8', available: true, image: IMG.p_car_service },
  { id: 'p8f', name: 'Engineering Supervision', nameAr: 'إشراف هندسي', price: 800, description: 'إشراف هندسي على مشروع البناء يومياً', category: 'engineering', storeId: 's8', available: true, image: IMG.p_car_service },
  // خبراء البناء s20
  { id: 'p20a', name: 'Site Inspection', nameAr: 'معاينة موقع', price: 300, description: 'معاينة موقع البناء وتقرير شامل', category: 'engineering', storeId: 's20', available: false, image: IMG.p_car_service },
];

export function AppProvider({ children }: { children: ReactNode }) {
  const [role, setRoleState] = useState<UserRole>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [stores] = useState<Store[]>(INITIAL_STORES);
  const [products] = useState<Product[]>(INITIAL_PRODUCTS);
  const [pickedLocation, setPickedLocation] = useState<PickedLocation | null>(null);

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
    pickedLocation, setPickedLocation,
  }), [role, cart, orders, stores, products, cartTotal, cartCount, pickedLocation]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}

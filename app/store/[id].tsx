import React, { useState, useRef } from 'react';
import {
  View, Text, StyleSheet, Pressable, Platform,
  ScrollView, Image, Animated, Dimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { Colors } from '@/constants/colors';
import { useApp, Product } from '@/context/AppContext';
import * as Haptics from 'expo-haptics';

const { width: SCREEN_W } = Dimensions.get('window');
const BANNER_H = 240;

const CAT_COLORS: Record<string, { color: string; gradient: [string, string] }> = {
  restaurants: { color: '#EF4444', gradient: ['#FF6B6B', '#EF4444'] },
  grocery: { color: '#22C55E', gradient: ['#4ADE80', '#22C55E'] },
  maintenance: { color: '#3B82F6', gradient: ['#60A5FA', '#3B82F6'] },
  cars: { color: '#8B5CF6', gradient: ['#A78BFA', '#8B5CF6'] },
  gold: { color: '#F59E0B', gradient: ['#FCD34D', '#F59E0B'] },
  hotels: { color: '#06B6D4', gradient: ['#22D3EE', '#06B6D4'] },
  animals: { color: '#F97316', gradient: ['#FB923C', '#F97316'] },
  engineering: { color: '#64748B', gradient: ['#94A3B8', '#64748B'] },
};

function AddButton({ product, count, onAdd, onRemove }: {
  product: Product; count: number; onAdd: () => void; onRemove: () => void;
}) {
  if (count === 0) {
    return (
      <Pressable
        style={[styles.addBtn, !product.available && styles.addBtnDisabled]}
        onPress={onAdd}
        disabled={!product.available}
      >
        <Ionicons name="add" size={20} color="#fff" />
      </Pressable>
    );
  }
  return (
    <View style={styles.qtyControl}>
      <Pressable style={styles.qtyBtnMinus} onPress={onRemove}>
        <Ionicons name="remove" size={15} color={Colors.teal} />
      </Pressable>
      <Text style={styles.qtyNum}>{count}</Text>
      <Pressable style={styles.qtyBtnPlus} onPress={onAdd}>
        <Ionicons name="add" size={15} color="#fff" />
      </Pressable>
    </View>
  );
}

function ProductCard({ product, cartQty, accentColor, onAdd, onRemove }: {
  product: Product; cartQty: number; accentColor: string;
  onAdd: () => void; onRemove: () => void;
}) {
  return (
    <View style={[styles.productCard, !product.available && styles.productCardDisabled]}>
      <View style={styles.productImgWrap}>
        {product.image ? (
          <Image source={product.image} resizeMode="cover" style={styles.productImg} />
        ) : (
          <View style={[styles.productImgPlaceholder, { backgroundColor: accentColor + '18' }]}>
            <Ionicons name="cube-outline" size={32} color={accentColor} />
          </View>
        )}
        {!product.available && (
          <View style={styles.unavailableOverlay}>
            <Text style={styles.unavailableText}>غير متاح</Text>
          </View>
        )}
        {cartQty > 0 && (
          <View style={[styles.cartQtyBadge, { backgroundColor: accentColor }]}>
            <Text style={styles.cartQtyBadgeText}>{cartQty}</Text>
          </View>
        )}
      </View>
      <View style={styles.productInfo}>
        <Text style={styles.productName} numberOfLines={1}>{product.nameAr}</Text>
        <Text style={styles.productDesc} numberOfLines={2}>{product.description}</Text>
        <View style={styles.productFooter}>
          <AddButton product={product} count={cartQty} onAdd={onAdd} onRemove={onRemove} />
          <View>
            <Text style={[styles.productPrice, { color: accentColor }]}>{product.price}</Text>
            <Text style={styles.currency}>د.ع</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

export default function StoreDetailScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { stores, products, addToCart, updateCartQty, cart, cartCount } = useApp();
  const scrollY = useRef(new Animated.Value(0)).current;

  const store = stores.find(s => s.id === id);
  const storeProducts = products.filter(p => p.storeId === id);
  const catStyle = CAT_COLORS[store?.category ?? ''] ?? { color: Colors.teal, gradient: [Colors.teal, Colors.tealDark] as [string, string] };
  const accentColor = catStyle.color;

  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const bottomPad = Platform.OS === 'web' ? 34 : insets.bottom;
  const cartStoreItems = cart.filter(c => c.storeId === id);
  const cartStoreQty = cartStoreItems.reduce((s, c) => s + c.quantity, 0);
  const cartStoreTotal = cartStoreItems.reduce((s, c) => s + c.product.price * c.quantity, 0);

  const getCartQty = (productId: string) => cart.find(c => c.product.id === productId)?.quantity ?? 0;

  const handleAdd = (product: Product) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const existing = cart.find(c => c.product.id === product.id);
    if (existing) updateCartQty(product.id, existing.quantity + 1);
    else addToCart({ product, quantity: 1, storeId: id! });
  };

  const handleRemove = (product: Product) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const existing = cart.find(c => c.product.id === product.id);
    if (existing) updateCartQty(product.id, existing.quantity - 1);
  };

  // Animated header values
  const headerOpacity = scrollY.interpolate({ inputRange: [BANNER_H - 80, BANNER_H - 20], outputRange: [0, 1], extrapolate: 'clamp' });
  const bannerScale = scrollY.interpolate({ inputRange: [-80, 0], outputRange: [1.2, 1], extrapolate: 'clamp' });
  const bannerOpacity = scrollY.interpolate({ inputRange: [0, BANNER_H * 0.6], outputRange: [1, 0.3], extrapolate: 'clamp' });

  if (!store) {
    return (
      <View style={[styles.container, { alignItems: 'center', justifyContent: 'center' }]}>
        <Ionicons name="storefront-outline" size={56} color={Colors.text3} />
        <Text style={styles.notFoundText}>المتجر غير موجود</Text>
        <Pressable style={[styles.goBackBtn, { backgroundColor: accentColor }]} onPress={() => router.back()}>
          <Text style={styles.goBackText}>العودة</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>

      {/* Sticky mini-header (appears on scroll) */}
      <Animated.View style={[styles.stickyHeader, { paddingTop: topPad, opacity: headerOpacity }]}>
        <LinearGradient colors={catStyle.gradient} style={styles.stickyHeaderGrad}>
          <Pressable style={styles.stickyBackBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-forward" size={20} color="#fff" />
          </Pressable>
          <Text style={styles.stickyTitle} numberOfLines={1}>{store.nameAr}</Text>
          <Pressable style={styles.stickyCartBtn} onPress={() => router.push('/(customer)/cart')}>
            <Ionicons name="cart" size={20} color="#fff" />
            {cartStoreQty > 0 && (
              <View style={[styles.cartBadge, { backgroundColor: accentColor }]}>
                <Text style={styles.cartBadgeText}>{cartStoreQty}</Text>
              </View>
            )}
          </Pressable>
        </LinearGradient>
      </Animated.View>

      <Animated.ScrollView
        showsVerticalScrollIndicator={false}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: Platform.OS !== 'web' })}
        scrollEventThrottle={16}
      >
        {/* Hero Banner */}
        <View style={styles.bannerContainer}>
          <Animated.View style={[styles.bannerImageWrap, { transform: [{ scale: bannerScale }], opacity: bannerOpacity }]}>
            {store.image ? (
              <Image source={store.image} resizeMode="cover" style={styles.bannerImage} />
            ) : (
              <LinearGradient colors={catStyle.gradient} style={styles.bannerFallback}>
                <Ionicons name="storefront" size={64} color="rgba(255,255,255,0.5)" />
              </LinearGradient>
            )}
            <LinearGradient
              colors={['transparent', 'rgba(0,0,0,0.75)']}
              style={styles.bannerOverlay}
            />
          </Animated.View>

          {/* Back + Cart buttons on banner */}
          <View style={[styles.bannerActions, { top: topPad + 10 }]}>
            <Pressable style={styles.bannerBtn} onPress={() => router.push('/(customer)/cart')}>
              <Ionicons name="cart" size={20} color="#fff" />
              {cartStoreQty > 0 && (
                <View style={styles.cartBadge}>
                  <Text style={styles.cartBadgeText}>{cartStoreQty}</Text>
                </View>
              )}
            </Pressable>
            <Pressable style={styles.bannerBtn} onPress={() => router.back()}>
              <Ionicons name="arrow-forward" size={20} color="#fff" />
            </Pressable>
          </View>

          {/* Store info on banner */}
          <View style={styles.bannerInfo}>
            <View style={[styles.statusPill, { backgroundColor: store.isOpen ? 'rgba(34,197,94,0.25)' : 'rgba(239,68,68,0.25)' }]}>
              <View style={[styles.statusDot, { backgroundColor: store.isOpen ? Colors.success : Colors.error }]} />
              <Text style={[styles.statusText, { color: store.isOpen ? '#86EFAC' : '#FCA5A5' }]}>
                {store.isOpen ? 'مفتوح الآن' : 'مغلق'}
              </Text>
            </View>
            <Text style={styles.storeName}>{store.nameAr}</Text>
            <Text style={styles.storeAddress}>
              <Ionicons name="location-outline" size={12} color="rgba(255,255,255,0.6)" /> {store.address}
            </Text>
          </View>
        </View>

        {/* Meta chips */}
        <View style={styles.metaCard}>
          <View style={styles.metaRow}>
            <View style={[styles.metaChip, { backgroundColor: accentColor + '12', borderColor: accentColor + '30' }]}>
              <Ionicons name="star" size={15} color="#F59E0B" />
              <Text style={[styles.metaChipText, { color: accentColor }]}>{store.rating} تقييم</Text>
            </View>
            <View style={[styles.metaChip, { backgroundColor: Colors.surface2, borderColor: Colors.border }]}>
              <Ionicons name="time-outline" size={15} color={Colors.text3} />
              <Text style={styles.metaChipTextGray}>{store.deliveryTime} دقيقة</Text>
            </View>
            <View style={[styles.metaChip, {
              backgroundColor: store.deliveryFee === 0 ? Colors.success + '12' : Colors.surface2,
              borderColor: store.deliveryFee === 0 ? Colors.success + '30' : Colors.border,
            }]}>
              <Ionicons name="bicycle-outline" size={15} color={store.deliveryFee === 0 ? Colors.success : Colors.text3} />
              <Text style={[styles.metaChipTextGray, store.deliveryFee === 0 && { color: Colors.success }]}>
                {store.deliveryFee === 0 ? 'مجاني' : `${store.deliveryFee} د.ع`}
              </Text>
            </View>
          </View>
        </View>

        {/* Products section */}
        {storeProducts.length === 0 ? (
          <View style={styles.emptyProducts}>
            <Ionicons name="cube-outline" size={56} color={Colors.text3} />
            <Text style={styles.emptyTitle}>لا توجد منتجات</Text>
            <Text style={styles.emptyText}>لم يضف هذا المتجر منتجات بعد</Text>
          </View>
        ) : (
          <View style={styles.productsSection}>
            <View style={styles.productsSectionHeader}>
              <Text style={styles.productsSectionCount}>{storeProducts.filter(p => p.available).length} متاح</Text>
              <View style={styles.productsSectionTitle}>
                <View style={[styles.menuDot, { backgroundColor: accentColor }]} />
                <Text style={styles.menuTitle}>القائمة</Text>
              </View>
            </View>

            <View style={styles.productsList}>
              {storeProducts.map(product => (
                <ProductCard
                  key={product.id}
                  product={product}
                  cartQty={getCartQty(product.id)}
                  accentColor={accentColor}
                  onAdd={() => handleAdd(product)}
                  onRemove={() => handleRemove(product)}
                />
              ))}
            </View>
          </View>
        )}
        <View style={{ height: cartStoreItems.length > 0 ? 130 : 40 }} />
      </Animated.ScrollView>

      {/* Cart bar */}
      {cartStoreItems.length > 0 && (
        <View style={[styles.cartBar, { paddingBottom: bottomPad + 10 }]}>
          <Pressable style={styles.viewCartBtn} onPress={() => router.push('/(customer)/cart')}>
            <LinearGradient colors={catStyle.gradient} style={styles.viewCartGrad}>
              <View style={styles.cartBarRight}>
                <View style={styles.cartCountBubble}>
                  <Text style={styles.cartCountText}>{cartStoreQty}</Text>
                </View>
                <Text style={styles.viewCartText}>عرض السلة</Text>
              </View>
              <Text style={styles.cartTotalText}>{cartStoreTotal} د.ع</Text>
            </LinearGradient>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface2 },

  // Sticky header
  stickyHeader: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 100 },
  stickyHeaderGrad: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 12, paddingTop: 8,
    justifyContent: 'space-between',
  },
  stickyBackBtn: { width: 38, height: 38, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  stickyTitle: { flex: 1, textAlign: 'center', fontSize: 17, fontFamily: 'Cairo_700Bold', color: '#fff', marginHorizontal: 8 },
  stickyCartBtn: { width: 38, height: 38, borderRadius: 12, backgroundColor: 'rgba(0,0,0,0.2)', alignItems: 'center', justifyContent: 'center', position: 'relative' },

  // Banner
  bannerContainer: { height: BANNER_H, position: 'relative' },
  bannerImageWrap: { position: 'absolute', inset: 0 } as any,
  bannerImage: { width: SCREEN_W, height: BANNER_H },
  bannerFallback: { width: SCREEN_W, height: BANNER_H, alignItems: 'center', justifyContent: 'center' },
  bannerOverlay: { ...StyleSheet.absoluteFillObject },
  bannerActions: {
    position: 'absolute', left: 16, right: 16,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  bannerBtn: {
    width: 42, height: 42, borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center',
    position: 'relative',
  },
  cartBadge: {
    position: 'absolute', top: -5, left: -5, width: 19, height: 19,
    borderRadius: 10, backgroundColor: Colors.error,
    alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff',
  },
  cartBadgeText: { fontSize: 10, fontFamily: 'Cairo_700Bold', color: '#fff' },
  bannerInfo: { position: 'absolute', bottom: 16, left: 16, right: 16, alignItems: 'flex-end' },
  statusPill: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4, marginBottom: 6, alignSelf: 'flex-end' },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 12, fontFamily: 'Cairo_700Bold' },
  storeName: { fontSize: 26, fontFamily: 'Cairo_700Bold', color: '#fff', textAlign: 'right' },
  storeAddress: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: 'rgba(255,255,255,0.6)', textAlign: 'right', marginTop: 4 },

  // Meta card
  metaCard: {
    backgroundColor: '#fff', marginHorizontal: 16, marginTop: -18, borderRadius: 18, padding: 14,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 12, elevation: 6,
    zIndex: 10,
  },
  metaRow: { flexDirection: 'row', gap: 8, justifyContent: 'center', flexWrap: 'wrap' },
  metaChip: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    borderRadius: 12, paddingHorizontal: 12, paddingVertical: 7,
    borderWidth: 1,
  },
  metaChipText: { fontSize: 13, fontFamily: 'Cairo_600SemiBold' },
  metaChipTextGray: { fontSize: 13, fontFamily: 'Cairo_600SemiBold', color: Colors.text2 },

  // Products section
  productsSection: { marginTop: 20 },
  productsSectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, marginBottom: 14,
  },
  productsSectionTitle: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  menuDot: { width: 9, height: 9, borderRadius: 5 },
  menuTitle: { fontSize: 20, fontFamily: 'Cairo_700Bold', color: Colors.text },
  productsSectionCount: { fontSize: 13, fontFamily: 'Cairo_400Regular', color: Colors.text3 },
  productsList: { paddingHorizontal: 16, gap: 0 },

  // Product card — horizontal full-width
  productCard: {
    backgroundColor: '#fff', borderRadius: 0, padding: 14,
    flexDirection: 'row', gap: 14, alignItems: 'flex-start',
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  productCardDisabled: { opacity: 0.55 },
  productImgWrap: { width: 90, height: 90, borderRadius: 16, overflow: 'hidden', position: 'relative', flexShrink: 0 },
  productImg: { width: 90, height: 90 },
  productImgPlaceholder: { width: 90, height: 90, alignItems: 'center', justifyContent: 'center' },
  unavailableOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' },
  unavailableText: { fontSize: 10, fontFamily: 'Cairo_700Bold', color: '#fff' },
  cartQtyBadge: {
    position: 'absolute', top: -5, right: -5, width: 22, height: 22,
    borderRadius: 11, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff',
  },
  cartQtyBadgeText: { fontSize: 11, fontFamily: 'Cairo_700Bold', color: '#fff' },
  productInfo: { flex: 1, gap: 4 },
  productName: { fontSize: 16, fontFamily: 'Cairo_700Bold', color: Colors.text, textAlign: 'right' },
  productDesc: { fontSize: 13, fontFamily: 'Cairo_400Regular', color: Colors.text3, textAlign: 'right', lineHeight: 19 },
  productFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  productPrice: { fontSize: 22, fontFamily: 'Cairo_700Bold', textAlign: 'center' },
  currency: { fontSize: 11, fontFamily: 'Cairo_400Regular', color: Colors.text3, textAlign: 'center', marginTop: -2 },

  // Add / qty
  addBtn: {
    width: 40, height: 40, borderRadius: 13, backgroundColor: Colors.teal,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: Colors.teal, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.35, shadowRadius: 8, elevation: 4,
  },
  addBtnDisabled: { backgroundColor: Colors.text3, shadowOpacity: 0 },
  qtyControl: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: Colors.surface2, borderRadius: 13, padding: 4 },
  qtyBtnMinus: { width: 32, height: 32, borderRadius: 10, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.border },
  qtyBtnPlus: { width: 32, height: 32, borderRadius: 10, backgroundColor: Colors.teal, alignItems: 'center', justifyContent: 'center' },
  qtyNum: { fontSize: 15, fontFamily: 'Cairo_700Bold', color: Colors.text, minWidth: 24, textAlign: 'center' },

  // Cart bar
  cartBar: {
    backgroundColor: '#fff', paddingHorizontal: 16, paddingTop: 14,
    borderTopWidth: 1, borderTopColor: Colors.border,
    shadowColor: '#000', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.08, shadowRadius: 12, elevation: 8,
  },
  viewCartBtn: { borderRadius: 18, overflow: 'hidden' },
  viewCartGrad: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingVertical: 16 },
  cartBarRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cartCountBubble: {
    width: 28, height: 28, borderRadius: 9, backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center', justifyContent: 'center',
  },
  cartCountText: { fontSize: 13, fontFamily: 'Cairo_700Bold', color: '#fff' },
  viewCartText: { fontSize: 16, fontFamily: 'Cairo_700Bold', color: '#fff' },
  cartTotalText: { fontSize: 16, fontFamily: 'Cairo_700Bold', color: '#fff' },

  // Empty
  emptyProducts: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingTop: 60 },
  emptyTitle: { fontSize: 20, fontFamily: 'Cairo_700Bold', color: Colors.text },
  emptyText: { fontSize: 14, fontFamily: 'Cairo_400Regular', color: Colors.text3, textAlign: 'center' },
  notFoundText: { fontSize: 18, fontFamily: 'Cairo_700Bold', color: Colors.text, marginTop: 16 },
  goBackBtn: { borderRadius: 14, paddingHorizontal: 24, paddingVertical: 12, marginTop: 16 },
  goBackText: { fontSize: 15, fontFamily: 'Cairo_700Bold', color: '#fff' },
});

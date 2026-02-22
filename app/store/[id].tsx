import React, { useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, Pressable,
  Platform, ScrollView, Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import Animated, {
  useSharedValue, useAnimatedStyle, withSpring, withTiming,
} from 'react-native-reanimated';
import { Colors } from '@/constants/colors';
import { useApp, Product } from '@/context/AppContext';
import * as Haptics from 'expo-haptics';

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

function CartButton({ count, onPress }: { count: number; onPress: () => void }) {
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const handlePress = () => {
    scale.value = withSpring(0.9, {}, () => { scale.value = withSpring(1); });
    onPress();
  };

  return (
    <Animated.View style={style}>
      <Pressable style={styles.cartBtn} onPress={handlePress}>
        <Ionicons name="cart" size={20} color="#fff" />
        {count > 0 && (
          <View style={styles.cartBadge}>
            <Text style={styles.cartBadgeText}>{count}</Text>
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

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
        <Ionicons name="add" size={18} color="#fff" />
      </Pressable>
    );
  }
  return (
    <View style={styles.qtyControl}>
      <Pressable style={styles.qtyBtn} onPress={onRemove}>
        <Ionicons name="remove" size={14} color={Colors.teal} />
      </Pressable>
      <Text style={styles.qtyNum}>{count}</Text>
      <Pressable style={[styles.qtyBtn, styles.qtyBtnAdd]} onPress={onAdd}>
        <Ionicons name="add" size={14} color="#fff" />
      </Pressable>
    </View>
  );
}

function ProductCard({ product, cartQty, onAdd, onRemove }: {
  product: Product; cartQty: number; onAdd: () => void; onRemove: () => void;
}) {
  return (
    <View style={[styles.productCard, !product.available && styles.productCardDisabled]}>
      <View style={styles.productBody}>
        <View style={styles.productImgWrap}>
          {product.image ? (
            <Image source={product.image} resizeMode="cover" style={{ width: 72, height: 72, borderRadius: 14 }} />
          ) : (
            <Ionicons name="cube-outline" size={30} color={Colors.teal} />
          )}
          {!product.available && (
            <View style={styles.unavailableOverlay}>
              <Text style={styles.unavailableText}>غير متاح</Text>
            </View>
          )}
        </View>
        <View style={styles.productInfo}>
          <Text style={styles.productName}>{product.nameAr}</Text>
          <Text style={styles.productDesc} numberOfLines={2}>{product.description}</Text>
        </View>
      </View>
      <View style={styles.productFooter}>
        <AddButton product={product} count={cartQty} onAdd={onAdd} onRemove={onRemove} />
        <Text style={styles.productPrice}>{product.price} <Text style={styles.currencyText}>ر.س</Text></Text>
      </View>
    </View>
  );
}

export default function StoreDetailScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { stores, products, addToCart, updateCartQty, cart, cartCount, cartTotal } = useApp();

  const store = stores.find(s => s.id === id);
  const storeProducts = products.filter(p => p.storeId === id);
  const catStyle = CAT_COLORS[store?.category ?? ''] ?? { color: Colors.teal, gradient: [Colors.teal, Colors.tealDark] as [string, string] };

  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const cartStoreItems = cart.filter(c => c.storeId === id);

  const getCartQty = (productId: string) => {
    return cart.find(c => c.product.id === productId)?.quantity ?? 0;
  };

  const handleAdd = (product: Product) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const existing = cart.find(c => c.product.id === product.id);
    if (existing) {
      updateCartQty(product.id, existing.quantity + 1);
    } else {
      addToCart({ product, quantity: 1, storeId: id! });
    }
  };

  const handleRemove = (product: Product) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const existing = cart.find(c => c.product.id === product.id);
    if (existing) {
      updateCartQty(product.id, existing.quantity - 1);
    }
  };

  if (!store) {
    return (
      <View style={[styles.container, { alignItems: 'center', justifyContent: 'center' }]}>
        <Ionicons name="storefront-outline" size={56} color={Colors.text3} />
        <Text style={styles.notFoundText}>المتجر غير موجود</Text>
        <Pressable style={styles.goBackBtn} onPress={() => router.back()}>
          <Text style={styles.goBackText}>العودة</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient colors={catStyle.gradient} style={[styles.header, { paddingTop: topPad + 10 }]}>
        <View style={styles.headerTop}>
          <CartButton count={cartStoreItems.reduce((s, c) => s + c.quantity, 0)} onPress={() => router.push('/(customer)/cart')} />
          <Pressable style={styles.backBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-forward" size={22} color="#fff" />
          </Pressable>
        </View>

        <View style={styles.storeHero}>
          <View style={styles.storeImgWrap}>
            {store.image ? (
              <Image source={store.image} resizeMode="cover" style={styles.storeImgBanner} />
            ) : (
              <View style={styles.storeIconCircle}>
                <Ionicons name="storefront" size={38} color="#fff" />
              </View>
            )}
          </View>
          <Text style={styles.storeName}>{store.nameAr}</Text>
          <View style={[styles.statusPill, { backgroundColor: store.isOpen ? 'rgba(34,197,94,0.25)' : 'rgba(239,68,68,0.25)' }]}>
            <View style={[styles.statusDot, { backgroundColor: store.isOpen ? Colors.success : Colors.error }]} />
            <Text style={[styles.statusText, { color: store.isOpen ? '#86EFAC' : '#FCA5A5' }]}>
              {store.isOpen ? 'مفتوح الآن' : 'مغلق'}
            </Text>
          </View>
        </View>

        <View style={styles.metaRow}>
          <View style={styles.metaChip}>
            <Ionicons name="star" size={13} color="#FCD34D" />
            <Text style={styles.metaChipText}>{store.rating}</Text>
          </View>
          <View style={styles.metaChip}>
            <Ionicons name="time-outline" size={13} color="rgba(255,255,255,0.7)" />
            <Text style={styles.metaChipText}>{store.deliveryTime} دقيقة</Text>
          </View>
          <View style={styles.metaChip}>
            <Ionicons name="bicycle-outline" size={13} color="rgba(255,255,255,0.7)" />
            <Text style={styles.metaChipText}>{store.deliveryFee === 0 ? 'توصيل مجاني' : `${store.deliveryFee} ر.س`}</Text>
          </View>
        </View>

        <View style={styles.addressRow}>
          <Ionicons name="location-outline" size={14} color="rgba(255,255,255,0.6)" />
          <Text style={styles.addressText}>{store.address}</Text>
        </View>
      </LinearGradient>

      {/* Products */}
      {storeProducts.length === 0 ? (
        <View style={styles.emptyProducts}>
          <Ionicons name="cube-outline" size={56} color={Colors.text3} />
          <Text style={styles.emptyTitle}>لا توجد منتجات</Text>
          <Text style={styles.emptyText}>لم يضف هذا المتجر منتجات بعد</Text>
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false}>
          <View style={styles.productsHeader}>
            <View style={styles.productsHeaderLeft}>
              <View style={[styles.menuDot, { backgroundColor: catStyle.color }]} />
              <Text style={styles.productsCount}>{storeProducts.length} منتج</Text>
            </View>
            <Text style={styles.menuTitle}>القائمة</Text>
          </View>

          <View style={styles.productsList}>
            {storeProducts.map(product => (
              <ProductCard
                key={product.id}
                product={product}
                cartQty={getCartQty(product.id)}
                onAdd={() => handleAdd(product)}
                onRemove={() => handleRemove(product)}
              />
            ))}
          </View>
          <View style={{ height: 120 }} />
        </ScrollView>
      )}

      {/* Cart Summary Bar */}
      {cartStoreItems.length > 0 && (
        <View style={[styles.cartBar, { paddingBottom: Platform.OS === 'web' ? 34 : insets.bottom + 10 }]}>
          <Pressable
            style={styles.viewCartBtn}
            onPress={() => router.push('/(customer)/cart')}
          >
            <LinearGradient colors={[catStyle.color, catStyle.gradient[1]]} style={styles.viewCartGrad}>
              <View style={styles.cartBarLeft}>
                <View style={styles.cartItemCount}>
                  <Text style={styles.cartItemCountText}>{cartStoreItems.reduce((s, c) => s + c.quantity, 0)}</Text>
                </View>
                <Text style={styles.viewCartText}>عرض السلة</Text>
              </View>
              <Text style={styles.cartTotalText}>
                {cartStoreItems.reduce((s, c) => s + c.product.price * c.quantity, 0)} ر.س
              </Text>
            </LinearGradient>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface2 },
  header: { paddingHorizontal: 20, paddingBottom: 20 },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  backBtn: {
    width: 42, height: 42, borderRadius: 13, backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  cartBtn: {
    width: 42, height: 42, borderRadius: 13, backgroundColor: 'rgba(0,0,0,0.2)',
    alignItems: 'center', justifyContent: 'center', position: 'relative',
  },
  cartBadge: {
    position: 'absolute', top: -4, right: -4, width: 18, height: 18,
    borderRadius: 9, backgroundColor: Colors.error, alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: '#fff',
  },
  cartBadgeText: { fontSize: 10, fontFamily: 'Cairo_700Bold', color: '#fff' },
  storeHero: { alignItems: 'center', gap: 10, marginBottom: 14 },
  storeIconCircle: {
    width: 80, height: 80, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: 'rgba(255,255,255,0.4)',
  },
  storeName: { fontSize: 24, fontFamily: 'Cairo_700Bold', color: '#fff', textAlign: 'center' },
  statusPill: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 5 },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  statusText: { fontSize: 13, fontFamily: 'Cairo_700Bold' },
  metaRow: { flexDirection: 'row', justifyContent: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 10 },
  metaChip: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 5,
  },
  metaChipText: { fontSize: 12, fontFamily: 'Cairo_600SemiBold', color: 'rgba(255,255,255,0.9)' },
  addressRow: { flexDirection: 'row', alignItems: 'center', gap: 5, justifyContent: 'center' },
  addressText: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: 'rgba(255,255,255,0.6)' },
  productsHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 20, paddingBottom: 12 },
  menuTitle: { fontSize: 20, fontFamily: 'Cairo_700Bold', color: Colors.text },
  productsHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  menuDot: { width: 8, height: 8, borderRadius: 4 },
  productsCount: { fontSize: 13, fontFamily: 'Cairo_400Regular', color: Colors.text3 },
  productsList: { paddingHorizontal: 16, gap: 12 },
  productCard: {
    backgroundColor: '#fff', borderRadius: 16, padding: 14,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.07, shadowRadius: 8, elevation: 3,
  },
  productCardDisabled: { opacity: 0.6 },
  productBody: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  storeImgWrap: { width: 90, height: 90, borderRadius: 22, overflow: 'hidden', borderWidth: 2.5, borderColor: 'rgba(255,255,255,0.4)' },
  storeImgBanner: { width: '100%', height: '100%' },
  productImgWrap: {
    width: 72, height: 72, borderRadius: 14,
    backgroundColor: Colors.teal + '12', alignItems: 'center', justifyContent: 'center',
    position: 'relative', overflow: 'hidden',
  },
  unavailableOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center', justifyContent: 'center',
  },
  unavailableText: { fontSize: 10, fontFamily: 'Cairo_700Bold', color: '#fff', textAlign: 'center' },
  productInfo: { flex: 1, gap: 4 },
  productName: { fontSize: 16, fontFamily: 'Cairo_700Bold', color: Colors.text, textAlign: 'right' },
  productDesc: { fontSize: 13, fontFamily: 'Cairo_400Regular', color: Colors.text3, textAlign: 'right', lineHeight: 19 },
  productFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  productPrice: { fontSize: 20, fontFamily: 'Cairo_700Bold', color: Colors.text },
  currencyText: { fontSize: 13, fontFamily: 'Cairo_400Regular', color: Colors.text3 },
  addBtn: {
    width: 38, height: 38, borderRadius: 12, backgroundColor: Colors.teal,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: Colors.teal, shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.35, shadowRadius: 6, elevation: 4,
  },
  addBtnDisabled: { backgroundColor: Colors.text3, shadowOpacity: 0 },
  qtyControl: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: Colors.surface2, borderRadius: 12, padding: 4,
  },
  qtyBtn: {
    width: 30, height: 30, borderRadius: 9, backgroundColor: '#fff',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.08, shadowRadius: 2, elevation: 1,
  },
  qtyBtnAdd: { backgroundColor: Colors.teal },
  qtyNum: { fontSize: 15, fontFamily: 'Cairo_700Bold', color: Colors.text, minWidth: 24, textAlign: 'center' },
  cartBar: {
    backgroundColor: '#fff', paddingHorizontal: 16, paddingTop: 12,
    borderTopWidth: 1, borderTopColor: Colors.border,
    shadowColor: '#000', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 6,
  },
  viewCartBtn: { borderRadius: 16, overflow: 'hidden' },
  viewCartGrad: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14 },
  cartBarLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cartItemCount: {
    width: 26, height: 26, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center', justifyContent: 'center',
  },
  cartItemCountText: { fontSize: 13, fontFamily: 'Cairo_700Bold', color: '#fff' },
  viewCartText: { fontSize: 16, fontFamily: 'Cairo_700Bold', color: '#fff' },
  cartTotalText: { fontSize: 16, fontFamily: 'Cairo_700Bold', color: '#fff' },
  emptyProducts: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  emptyTitle: { fontSize: 20, fontFamily: 'Cairo_700Bold', color: Colors.text },
  emptyText: { fontSize: 14, fontFamily: 'Cairo_400Regular', color: Colors.text3, textAlign: 'center' },
  notFoundText: { fontSize: 18, fontFamily: 'Cairo_700Bold', color: Colors.text, marginTop: 16 },
  goBackBtn: { backgroundColor: Colors.teal, borderRadius: 14, paddingHorizontal: 24, paddingVertical: 12, marginTop: 16 },
  goBackText: { fontSize: 15, fontFamily: 'Cairo_700Bold', color: '#fff' },
});

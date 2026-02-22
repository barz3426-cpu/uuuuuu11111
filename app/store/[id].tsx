import React, { useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, Pressable, Platform, ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { Colors } from '@/constants/colors';
import { useApp, Product } from '@/context/AppContext';
import * as Haptics from 'expo-haptics';

function ProductCard({ product, onAdd }: { product: Product; onAdd: () => void }) {
  return (
    <View style={styles.productCard}>
      <View style={styles.productImgPlaceholder}>
        <Ionicons name="cube-outline" size={28} color={Colors.teal} />
      </View>
      <View style={styles.productInfo}>
        <Text style={styles.productName}>{product.nameAr}</Text>
        <Text style={styles.productDesc} numberOfLines={2}>{product.description}</Text>
        <View style={styles.productFooter}>
          <Pressable
            style={({ pressed }) => [styles.addBtn, { opacity: product.available ? (pressed ? 0.8 : 1) : 0.4 }]}
            onPress={onAdd}
            disabled={!product.available}
          >
            <Ionicons name="add" size={18} color="#fff" />
          </Pressable>
          <Text style={styles.productPrice}>{product.price} ر.س</Text>
        </View>
      </View>
    </View>
  );
}

export default function StoreDetailScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { stores, products, addToCart, cartCount } = useApp();

  const store = stores.find(s => s.id === id);
  const storeProducts = products.filter(p => p.storeId === id);

  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set());

  if (!store) {
    return (
      <View style={styles.container}>
        <Text style={{ textAlign: 'center', marginTop: 100 }}>المتجر غير موجود</Text>
      </View>
    );
  }

  const handleAdd = (product: Product) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    addToCart({ product, quantity: 1, storeId: store.id });
    setAddedIds(prev => new Set([...prev, product.id]));
  };

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#0B1929', '#102240']} style={[styles.storeHeader, { paddingTop: topPad + 10 }]}>
        <View style={styles.headerRow}>
          <View style={styles.headerActions}>
            {cartCount > 0 && (
              <Pressable style={styles.cartBtn} onPress={() => router.push('/(customer)/cart')}>
                <Ionicons name="cart" size={20} color="#fff" />
                <View style={styles.cartBadge}>
                  <Text style={styles.cartBadgeText}>{cartCount}</Text>
                </View>
              </Pressable>
            )}
          </View>
          <Pressable style={styles.backBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-forward" size={22} color="#fff" />
          </Pressable>
        </View>

        <View style={styles.storeIconWrap}>
          <View style={styles.storeIcon}>
            <Ionicons name="storefront" size={36} color={Colors.teal} />
          </View>
        </View>
        <Text style={styles.storeName}>{store.nameAr}</Text>

        <View style={styles.storeMetaRow}>
          <View style={styles.metaBadge}>
            <Ionicons name="star" size={12} color={Colors.warning} />
            <Text style={styles.metaText}>{store.rating}</Text>
          </View>
          <View style={styles.metaBadge}>
            <Ionicons name="time" size={12} color="rgba(255,255,255,0.6)" />
            <Text style={styles.metaText}>{store.deliveryTime} دقيقة</Text>
          </View>
          <View style={styles.metaBadge}>
            <Ionicons name="bicycle" size={12} color="rgba(255,255,255,0.6)" />
            <Text style={styles.metaText}>{store.deliveryFee === 0 ? 'توصيل مجاني' : `${store.deliveryFee} ر.س`}</Text>
          </View>
          <View style={[styles.metaBadge, { backgroundColor: store.isOpen ? Colors.success + '30' : Colors.error + '30' }]}>
            <Text style={[styles.metaText, { color: store.isOpen ? Colors.success : Colors.error }]}>
              {store.isOpen ? 'مفتوح' : 'مغلق'}
            </Text>
          </View>
        </View>

        <View style={styles.addressRow}>
          <Ionicons name="location-outline" size={14} color="rgba(255,255,255,0.5)" />
          <Text style={styles.storeAddress}>{store.address}</Text>
        </View>
      </LinearGradient>

      {storeProducts.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="cube-outline" size={56} color={Colors.text3} />
          <Text style={styles.emptyText}>لا توجد منتجات في هذا المتجر</Text>
        </View>
      ) : (
        <FlatList
          data={storeProducts}
          keyExtractor={p => p.id}
          renderItem={({ item }) => (
            <ProductCard product={item} onAdd={() => handleAdd(item)} />
          )}
          contentContainerStyle={styles.productList}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <Text style={styles.menuHeader}>قائمة المنتجات ({storeProducts.length})</Text>
          }
        />
      )}

      {cartCount > 0 && (
        <View style={[styles.cartBar, { paddingBottom: Platform.OS === 'web' ? 34 : insets.bottom + 10 }]}>
          <Pressable style={styles.viewCartBtn} onPress={() => router.push('/(customer)/cart')}>
            <LinearGradient colors={['#00B4A6', '#007A70']} style={styles.viewCartGrad}>
              <Text style={styles.viewCartText}>عرض السلة • {cartCount} منتج</Text>
              <Ionicons name="arrow-back" size={18} color="#fff" />
            </LinearGradient>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface2 },
  storeHeader: { paddingHorizontal: 20, paddingBottom: 20 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  backBtn: {
    width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center', justifyContent: 'center',
  },
  headerActions: { flexDirection: 'row', gap: 10 },
  cartBtn: {
    width: 40, height: 40, borderRadius: 12, backgroundColor: Colors.teal,
    alignItems: 'center', justifyContent: 'center',
  },
  cartBadge: {
    position: 'absolute', top: -4, right: -4,
    backgroundColor: Colors.error, borderRadius: 8, width: 16, height: 16,
    alignItems: 'center', justifyContent: 'center',
  },
  cartBadgeText: { fontSize: 10, fontFamily: 'Cairo_700Bold', color: '#fff' },
  storeIconWrap: { alignItems: 'center', marginBottom: 12 },
  storeIcon: {
    width: 72, height: 72, borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: Colors.teal + '50',
  },
  storeName: { fontSize: 22, fontFamily: 'Cairo_700Bold', color: '#fff', textAlign: 'center', marginBottom: 12 },
  storeMetaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginBottom: 10 },
  metaBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4,
  },
  metaText: { fontSize: 12, fontFamily: 'Cairo_600SemiBold', color: 'rgba(255,255,255,0.8)' },
  addressRow: { flexDirection: 'row', alignItems: 'center', gap: 4, justifyContent: 'center' },
  storeAddress: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: 'rgba(255,255,255,0.5)' },
  productList: { padding: 16, gap: 12, paddingBottom: 120 },
  menuHeader: { fontSize: 17, fontFamily: 'Cairo_700Bold', color: Colors.text, textAlign: 'right', marginBottom: 8 },
  productCard: {
    backgroundColor: '#fff', borderRadius: 14, padding: 14,
    flexDirection: 'row', gap: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
  },
  productImgPlaceholder: {
    width: 64, height: 64, borderRadius: 12,
    backgroundColor: Colors.teal + '15', alignItems: 'center', justifyContent: 'center',
  },
  productInfo: { flex: 1 },
  productName: { fontSize: 15, fontFamily: 'Cairo_600SemiBold', color: Colors.text, textAlign: 'right' },
  productDesc: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: Colors.text3, textAlign: 'right', marginTop: 4, marginBottom: 8 },
  productFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  productPrice: { fontSize: 16, fontFamily: 'Cairo_700Bold', color: Colors.teal },
  addBtn: {
    width: 32, height: 32, borderRadius: 10, backgroundColor: Colors.teal,
    alignItems: 'center', justifyContent: 'center',
  },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  emptyText: { fontSize: 15, fontFamily: 'Cairo_400Regular', color: Colors.text3 },
  cartBar: { backgroundColor: '#fff', paddingHorizontal: 20, paddingTop: 12, borderTopWidth: 1, borderTopColor: Colors.border },
  viewCartBtn: { borderRadius: 14, overflow: 'hidden' },
  viewCartGrad: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 14 },
  viewCartText: { fontSize: 15, fontFamily: 'Cairo_700Bold', color: '#fff' },
});

import React, { useState, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Pressable,
  TextInput, Platform, FlatList, Dimensions, Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import Animated, {
  useSharedValue, useAnimatedStyle, withSpring, withTiming,
} from 'react-native-reanimated';
import { Colors } from '@/constants/colors';
import { useApp } from '@/context/AppContext';
import * as Haptics from 'expo-haptics';

const { width: SCREEN_W } = Dimensions.get('window');

const CATEGORIES = [
  { id: 'restaurants', label: 'مطاعم', icon: 'restaurant' as const, color: '#EF4444', bg: '#FEE2E2', gradient: ['#FF6B6B', '#EF4444'] as const },
  { id: 'grocery', label: 'بقالة', icon: 'basket' as const, color: '#22C55E', bg: '#DCFCE7', gradient: ['#4ADE80', '#22C55E'] as const },
  { id: 'maintenance', label: 'صيانة', icon: 'construct' as const, color: '#3B82F6', bg: '#DBEAFE', gradient: ['#60A5FA', '#3B82F6'] as const },
  { id: 'cars', label: 'سيارات', icon: 'car' as const, color: '#8B5CF6', bg: '#EDE9FE', gradient: ['#A78BFA', '#8B5CF6'] as const },
  { id: 'gold', label: 'ذهب', icon: 'diamond' as const, color: '#F59E0B', bg: '#FEF3C7', gradient: ['#FCD34D', '#F59E0B'] as const },
  { id: 'hotels', label: 'فنادق', icon: 'bed' as const, color: '#06B6D4', bg: '#CFFAFE', gradient: ['#22D3EE', '#06B6D4'] as const },
  { id: 'animals', label: 'حيوانات', icon: 'paw' as const, color: '#F97316', bg: '#FFEDD5', gradient: ['#FB923C', '#F97316'] as const },
  { id: 'engineering', label: 'هندسة', icon: 'hammer' as const, color: '#64748B', bg: '#F1F5F9', gradient: ['#94A3B8', '#64748B'] as const },
];

const PROMOS = [
  { id: '1', title: 'خصم 30% على المطاعم', sub: 'كود: FOOD30', color: ['#EF4444', '#B91C1C'] as const, icon: 'restaurant' },
  { id: '2', title: 'توصيل مجاني هذا الأسبوع', sub: 'لأول طلبين', color: ['#0EA5E9', '#007A70'] as const, icon: 'bicycle' },
  { id: '3', title: 'عروض الصيانة المنزلية', sub: 'توفير حتى 50%', color: ['#3B82F6', '#1D4ED8'] as const, icon: 'construct' },
];

function AnimatedCatCard({ cat, index }: { cat: typeof CATEGORIES[0]; index: number }) {
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Animated.View style={[styles.catCardWrap, style]}>
      <Pressable
        style={styles.catCard}
        onPressIn={() => { scale.value = withSpring(0.93); }}
        onPressOut={() => { scale.value = withSpring(1); }}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          router.push({ pathname: '/category/[id]', params: { id: cat.id } });
        }}
      >
        <LinearGradient colors={cat.gradient} style={styles.catGradient}>
          <Ionicons name={cat.icon} size={26} color="#fff" />
        </LinearGradient>
        <Text style={styles.catLabel}>{cat.label}</Text>
      </Pressable>
    </Animated.View>
  );
}

function PromoCard({ promo }: { promo: typeof PROMOS[0] }) {
  return (
    <Pressable style={styles.promoCard}>
      <LinearGradient colors={promo.color} style={styles.promoGrad}>
        <View style={styles.promoContent}>
          <View style={styles.promoIconWrap}>
            <Ionicons name={promo.icon as any} size={28} color="rgba(255,255,255,0.3)" />
          </View>
          <View style={styles.promoText}>
            <Text style={styles.promoTitle}>{promo.title}</Text>
            <Text style={styles.promoSub}>{promo.sub}</Text>
          </View>
          <View style={styles.promoArrow}>
            <Ionicons name="arrow-back" size={18} color="rgba(255,255,255,0.8)" />
          </View>
        </View>
      </LinearGradient>
    </Pressable>
  );
}

function TopStoreCard({ store }: { store: any }) {
  return (
    <Pressable
      style={({ pressed }) => [styles.topStore, { opacity: pressed ? 0.9 : 1 }]}
      onPress={() => router.push({ pathname: '/store/[id]', params: { id: store.id } })}
    >
      <View style={styles.topStoreImg}>
        {store.image ? (
          <Image source={store.image} resizeMode="cover" style={styles.topStoreImgPhoto} />
        ) : (
          <Ionicons name="storefront" size={28} color={Colors.teal} />
        )}
        <View style={[styles.topStoreOpen, { backgroundColor: store.isOpen ? Colors.success : Colors.error }]} />
      </View>
      <View style={styles.topStoreInfo}>
        <Text style={styles.topStoreName} numberOfLines={1}>{store.nameAr}</Text>
        <View style={styles.topStoreRating}>
          <Ionicons name="star" size={11} color={Colors.warning} />
          <Text style={styles.topStoreRatingText}>{store.rating}</Text>
        </View>
        <Text style={styles.topStoreTime}>{store.deliveryTime} د</Text>
      </View>
    </Pressable>
  );
}

export default function CustomerHome() {
  const insets = useSafeAreaInsets();
  const { stores, cartCount } = useApp();
  const [search, setSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const topStores = stores.filter(s => s.isOpen).slice(0, 5);

  const filteredStores = search
    ? stores.filter(s => s.nameAr.includes(search) || s.name.toLowerCase().includes(search.toLowerCase()))
    : [];

  return (
    <View style={styles.container}>
      {/* Sticky Header */}
      <LinearGradient colors={['#0C4A6E', '#0369A1', '#0284C7']} style={[styles.headerGrad, { paddingTop: topPad + 8 }]}>
        <View style={styles.headerTop}>
          <Pressable onPress={() => router.push('/(customer)/profile')} style={styles.avatarBtn}>
            <LinearGradient colors={['#0EA5E9', '#007A70']} style={styles.avatar}>
              <Ionicons name="person" size={16} color="#fff" />
            </LinearGradient>
          </Pressable>

          <View style={styles.locationWrap}>
            <Ionicons name="location" size={14} color={Colors.teal} />
            <Text style={styles.locationText}>الرياض، حي النزهة</Text>
            <Ionicons name="chevron-down" size={14} color="rgba(255,255,255,0.5)" />
          </View>

          <Pressable style={styles.cartHeaderBtn} onPress={() => router.push('/(customer)/cart')}>
            <Ionicons name="cart-outline" size={22} color="#fff" />
            {cartCount > 0 && (
              <View style={styles.cartBadge}>
                <Text style={styles.cartBadgeText}>{cartCount}</Text>
              </View>
            )}
          </Pressable>
        </View>

        <View style={styles.greetRow}>
          <Text style={styles.greeting}>مرحباً، اختر خدمتك</Text>
          <Text style={styles.subGreeting}>10 كم حولك • {stores.length} متجر</Text>
        </View>

        <View style={[styles.searchBar, searchFocused && styles.searchBarFocused]}>
          <Ionicons name="search" size={18} color={searchFocused ? Colors.teal : Colors.text3} />
          <TextInput
            style={styles.searchInput}
            placeholder="ابحث عن متجر أو خدمة..."
            placeholderTextColor={Colors.text3}
            value={search}
            onChangeText={setSearch}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
          />
          {!!search && (
            <Pressable onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={18} color={Colors.text3} />
            </Pressable>
          )}
        </View>
      </LinearGradient>

      {/* Search Results Overlay */}
      {!!search && (
        <View style={styles.searchResults}>
          {filteredStores.length === 0 ? (
            <View style={styles.searchEmpty}>
              <Ionicons name="search-outline" size={32} color={Colors.text3} />
              <Text style={styles.searchEmptyText}>لا توجد نتائج لـ "{search}"</Text>
            </View>
          ) : (
            <FlatList
              data={filteredStores}
              keyExtractor={s => s.id}
              renderItem={({ item }) => (
                <Pressable
                  style={styles.searchResultItem}
                  onPress={() => {
                    setSearch('');
                    router.push({ pathname: '/store/[id]', params: { id: item.id } });
                  }}
                >
                  <View style={styles.searchResultIcon}>
                    <Ionicons name="storefront" size={20} color={Colors.teal} />
                  </View>
                  <View style={styles.searchResultInfo}>
                    <Text style={styles.searchResultName}>{item.nameAr}</Text>
                    <Text style={styles.searchResultMeta}>{item.rating} ★ • {item.deliveryTime} دقيقة</Text>
                  </View>
                  <Ionicons name="chevron-back" size={16} color={Colors.text3} />
                </Pressable>
              )}
            />
          )}
        </View>
      )}

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Promotions Carousel */}
        <View style={styles.section}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.promosRow}>
            {PROMOS.map(p => <PromoCard key={p.id} promo={p} />)}
          </ScrollView>
        </View>

        {/* Categories Grid */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="apps" size={18} color={Colors.teal} />
            <Text style={styles.sectionTitle}>الأقسام</Text>
          </View>
          <View style={styles.catGrid}>
            {CATEGORIES.map((cat, i) => (
              <AnimatedCatCard key={cat.id} cat={cat} index={i} />
            ))}
          </View>
        </View>

        {/* Top Open Stores */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="flame" size={18} color={Colors.orange} />
            <Text style={styles.sectionTitle}>متاح الآن</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.topStoresRow}>
            {topStores.map(s => <TopStoreCard key={s.id} store={s} />)}
          </ScrollView>
        </View>

        {/* All Stores */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="storefront" size={18} color={Colors.navy} />
            <Text style={styles.sectionTitle}>جميع المتاجر</Text>
          </View>
          {stores.map(store => (
            <Pressable
              key={store.id}
              style={({ pressed }) => [styles.storeCard, { opacity: pressed ? 0.92 : 1 }]}
              onPress={() => router.push({ pathname: '/store/[id]', params: { id: store.id } })}
            >
              <View style={styles.storeLeft}>
                <View style={styles.storeIconWrap}>
                  {store.image ? (
                    <Image source={store.image} resizeMode="cover" style={styles.storeCardImg} />
                  ) : (
                    <Ionicons name="storefront" size={26} color={Colors.teal} />
                  )}
                  <View style={[styles.storeDot, { backgroundColor: store.isOpen ? Colors.success : Colors.error }]} />
                </View>
              </View>
              <View style={styles.storeInfo}>
                <View style={styles.storeNameRow}>
                  <View style={[styles.storeStatusBadge, { backgroundColor: store.isOpen ? '#DCFCE7' : '#FEE2E2' }]}>
                    <Text style={[styles.storeStatusText, { color: store.isOpen ? '#15803D' : '#DC2626' }]}>
                      {store.isOpen ? 'مفتوح' : 'مغلق'}
                    </Text>
                  </View>
                  <Text style={styles.storeName}>{store.nameAr}</Text>
                </View>
                <View style={styles.storeMetaRow}>
                  <View style={styles.storeMeta}>
                    <Ionicons name="star" size={11} color={Colors.warning} />
                    <Text style={styles.storeMetaText}>{store.rating}</Text>
                  </View>
                  <Text style={styles.dot}>·</Text>
                  <View style={styles.storeMeta}>
                    <Ionicons name="time-outline" size={11} color={Colors.text3} />
                    <Text style={styles.storeMetaText}>{store.deliveryTime} دقيقة</Text>
                  </View>
                  <Text style={styles.dot}>·</Text>
                  <Text style={styles.storeMetaText}>
                    {store.deliveryFee === 0 ? 'توصيل مجاني' : `توصيل ${store.deliveryFee} د.ع`}
                  </Text>
                </View>
                <Text style={styles.storeAddr} numberOfLines={1}>{store.address}</Text>
              </View>
              <Ionicons name="chevron-back" size={18} color={Colors.text3} />
            </Pressable>
          ))}
        </View>

        <View style={{ height: 110 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface2 },

  // Header
  headerGrad: { paddingHorizontal: 20, paddingBottom: 18 },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  avatarBtn: {},
  avatar: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  locationWrap: { flexDirection: 'row', alignItems: 'center', gap: 4, flex: 1, justifyContent: 'center' },
  locationText: { fontSize: 14, fontFamily: 'Cairo_600SemiBold', color: '#fff' },
  cartHeaderBtn: { position: 'relative', padding: 4 },
  cartBadge: {
    position: 'absolute', top: -2, right: -2, width: 16, height: 16,
    borderRadius: 8, backgroundColor: Colors.error, alignItems: 'center', justifyContent: 'center',
  },
  cartBadgeText: { fontSize: 9, fontFamily: 'Cairo_700Bold', color: '#fff' },
  greetRow: { marginBottom: 14 },
  greeting: { fontSize: 24, fontFamily: 'Cairo_700Bold', color: '#fff', textAlign: 'right' },
  subGreeting: { fontSize: 13, fontFamily: 'Cairo_400Regular', color: 'rgba(255,255,255,0.55)', textAlign: 'right', marginTop: 2 },
  searchBar: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: 'rgba(255,255,255,0.95)', borderRadius: 14,
    paddingHorizontal: 14, paddingVertical: 12,
    borderWidth: 2, borderColor: 'transparent',
  },
  searchBarFocused: { borderColor: Colors.teal },
  searchInput: { flex: 1, fontSize: 14, fontFamily: 'Cairo_400Regular', color: Colors.text, textAlign: 'right' },

  // Search overlay
  searchResults: {
    position: 'absolute', top: Platform.OS === 'web' ? 185 : 200, left: 0, right: 0, bottom: 0,
    backgroundColor: '#fff', zIndex: 100,
  },
  searchEmpty: { alignItems: 'center', paddingTop: 60, gap: 12 },
  searchEmptyText: { fontSize: 15, fontFamily: 'Cairo_400Regular', color: Colors.text3 },
  searchResultItem: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 20, paddingVertical: 14,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  searchResultIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: Colors.teal + '15', alignItems: 'center', justifyContent: 'center' },
  searchResultInfo: { flex: 1 },
  searchResultName: { fontSize: 15, fontFamily: 'Cairo_600SemiBold', color: Colors.text, textAlign: 'right' },
  searchResultMeta: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: Colors.text3, textAlign: 'right' },

  // Scroll
  scroll: { flex: 1 },
  section: { paddingTop: 20 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20, marginBottom: 14, justifyContent: 'flex-end' },
  sectionTitle: { fontSize: 18, fontFamily: 'Cairo_700Bold', color: Colors.text },

  // Promos
  promosRow: { paddingHorizontal: 20, gap: 12 },
  promoCard: { width: SCREEN_W * 0.75, borderRadius: 18, overflow: 'hidden' },
  promoGrad: { borderRadius: 18 },
  promoContent: { flexDirection: 'row', alignItems: 'center', padding: 18, gap: 12 },
  promoIconWrap: {},
  promoText: { flex: 1 },
  promoTitle: { fontSize: 16, fontFamily: 'Cairo_700Bold', color: '#fff', textAlign: 'right' },
  promoSub: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: 'rgba(255,255,255,0.75)', marginTop: 3, textAlign: 'right' },
  promoArrow: {},

  // Categories grid
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 14, gap: 0 },
  catCardWrap: { width: '25%', alignItems: 'center', marginBottom: 16 },
  catCard: { alignItems: 'center', gap: 8 },
  catGradient: {
    width: 60, height: 60, borderRadius: 18,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 8, elevation: 5,
  },
  catLabel: { fontSize: 12, fontFamily: 'Cairo_600SemiBold', color: Colors.text, textAlign: 'center' },

  // Top stores horizontal
  topStoresRow: { paddingHorizontal: 20, gap: 12 },
  topStore: {
    width: 110, backgroundColor: '#fff', borderRadius: 16, overflow: 'hidden',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.07, shadowRadius: 6, elevation: 3,
  },
  topStoreImg: {
    height: 70, backgroundColor: Colors.teal + '12',
    alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden',
  },
  topStoreImgPhoto: { width: '100%', height: '100%' },
  topStoreOpen: {
    position: 'absolute', top: 6, right: 6,
    width: 10, height: 10, borderRadius: 5,
    borderWidth: 2, borderColor: '#fff',
  },
  openDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.success },
  topStoreInfo: { padding: 8 },
  topStoreName: { fontSize: 12, fontFamily: 'Cairo_700Bold', color: Colors.text, textAlign: 'center', marginBottom: 3 },
  topStoreRating: { flexDirection: 'row', alignItems: 'center', gap: 2, justifyContent: 'center' },
  topStoreRatingText: { fontSize: 11, fontFamily: 'Cairo_600SemiBold', color: Colors.text2 },
  topStoreTime: { fontSize: 11, fontFamily: 'Cairo_400Regular', color: Colors.text3, textAlign: 'center', marginTop: 2 },

  // All stores list
  storeCard: {
    backgroundColor: '#fff', marginHorizontal: 16, borderRadius: 16,
    flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12, marginBottom: 10,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 6, elevation: 3,
  },
  storeLeft: {},
  storeIconWrap: {
    width: 52, height: 52, borderRadius: 15, backgroundColor: Colors.teal + '12',
    alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden',
  },
  storeCardImg: { width: '100%', height: '100%', borderRadius: 15 },
  storeDot: {
    position: 'absolute', bottom: 2, right: 2, width: 10, height: 10,
    borderRadius: 5, borderWidth: 2, borderColor: '#fff',
  },
  storeInfo: { flex: 1, gap: 4 },
  storeNameRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 8 },
  storeName: { fontSize: 15, fontFamily: 'Cairo_700Bold', color: Colors.text, textAlign: 'right' },
  storeStatusBadge: { borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2 },
  storeStatusText: { fontSize: 10, fontFamily: 'Cairo_700Bold' },
  storeMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, justifyContent: 'flex-end', flexWrap: 'wrap' },
  storeMeta: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  storeMetaText: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: Colors.text2 },
  dot: { fontSize: 12, color: Colors.text3 },
  storeAddr: { fontSize: 11, fontFamily: 'Cairo_400Regular', color: Colors.text3, textAlign: 'right' },
});

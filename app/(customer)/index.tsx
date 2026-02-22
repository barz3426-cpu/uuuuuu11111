import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Pressable,
  TextInput, Platform, FlatList,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Colors } from '@/constants/colors';
import { useApp } from '@/context/AppContext';

const CATEGORIES = [
  { id: 'restaurants', label: 'مطاعم', icon: 'restaurant' as const, color: '#EF4444', bg: '#FEE2E2' },
  { id: 'grocery', label: 'بقالة', icon: 'basket' as const, color: '#22C55E', bg: '#DCFCE7' },
  { id: 'maintenance', label: 'صيانة', icon: 'construct' as const, color: '#3B82F6', bg: '#DBEAFE' },
  { id: 'cars', label: 'سيارات', icon: 'car' as const, color: '#8B5CF6', bg: '#EDE9FE' },
  { id: 'gold', label: 'ذهب', icon: 'diamond' as const, color: '#F59E0B', bg: '#FEF3C7' },
  { id: 'hotels', label: 'فنادق', icon: 'bed' as const, color: '#06B6D4', bg: '#CFFAFE' },
  { id: 'animals', label: 'حيوانات', icon: 'paw' as const, color: '#F97316', bg: '#FFEDD5' },
  { id: 'engineering', label: 'هندسة', icon: 'hammer' as const, color: '#64748B', bg: '#F1F5F9' },
];

function CategoryCard({ cat, onPress }: { cat: typeof CATEGORIES[0]; onPress: () => void }) {
  return (
    <Pressable
      style={({ pressed }) => [styles.catCard, { opacity: pressed ? 0.85 : 1 }]}
      onPress={onPress}
    >
      <View style={[styles.catIcon, { backgroundColor: cat.bg }]}>
        <Ionicons name={cat.icon} size={24} color={cat.color} />
      </View>
      <Text style={styles.catLabel}>{cat.label}</Text>
    </Pressable>
  );
}

function StoreCard({ store, onPress }: { store: any; onPress: () => void }) {
  return (
    <Pressable
      style={({ pressed }) => [styles.storeCard, { opacity: pressed ? 0.9 : 1 }]}
      onPress={onPress}
    >
      <View style={styles.storeImagePlaceholder}>
        <Ionicons name="storefront" size={32} color={Colors.teal} />
      </View>
      <View style={styles.storeInfo}>
        <View style={styles.storeHeader}>
          <Text style={styles.storeName}>{store.nameAr}</Text>
          <View style={[styles.statusBadge, { backgroundColor: store.isOpen ? '#DCFCE7' : '#FEE2E2' }]}>
            <Text style={[styles.statusText, { color: store.isOpen ? '#16A34A' : '#DC2626' }]}>
              {store.isOpen ? 'مفتوح' : 'مغلق'}
            </Text>
          </View>
        </View>
        <View style={styles.storeStats}>
          <Ionicons name="star" size={12} color={Colors.warning} />
          <Text style={styles.storeStat}>{store.rating}</Text>
          <Text style={styles.statSep}>•</Text>
          <Ionicons name="time" size={12} color={Colors.text3} />
          <Text style={styles.storeStat}>{store.deliveryTime} دقيقة</Text>
          <Text style={styles.statSep}>•</Text>
          <Text style={styles.storeStat}>{store.deliveryFee === 0 ? 'توصيل مجاني' : `${store.deliveryFee} ر.س`}</Text>
        </View>
        <Text style={styles.storeAddr} numberOfLines={1}>{store.address}</Text>
      </View>
    </Pressable>
  );
}

export default function CustomerHome() {
  const insets = useSafeAreaInsets();
  const { stores } = useApp();
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState<string | null>(null);

  const filteredStores = stores.filter(s => {
    const matchSearch = !search || s.nameAr.includes(search) || s.name.toLowerCase().includes(search.toLowerCase());
    const matchCat = !selectedCat || s.category === selectedCat;
    return matchSearch && matchCat;
  });

  const topPad = Platform.OS === 'web' ? 67 : insets.top;

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#0B1929', '#102240']} style={[styles.headerGrad, { paddingTop: topPad + 10 }]}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.greeting}>مرحباً</Text>
            <Text style={styles.locationRow}>
              <Ionicons name="location" size={14} color={Colors.teal} /> الرياض، السعودية
            </Text>
          </View>
          <Pressable style={styles.notifBtn}>
            <Ionicons name="notifications-outline" size={22} color="#fff" />
          </Pressable>
        </View>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color={Colors.text3} />
          <TextInput
            style={styles.searchInput}
            placeholder="ابحث عن خدمة أو متجر..."
            placeholderTextColor={Colors.text3}
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 && (
            <Pressable onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={18} color={Colors.text3} />
            </Pressable>
          )}
        </View>
      </LinearGradient>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>الأقسام</Text>
          <FlatList
            data={CATEGORIES}
            keyExtractor={c => c.id}
            numColumns={4}
            scrollEnabled={false}
            renderItem={({ item }) => (
              <CategoryCard
                cat={item}
                onPress={() => setSelectedCat(selectedCat === item.id ? null : item.id)}
              />
            )}
            contentContainerStyle={styles.catGrid}
          />
        </View>

        {selectedCat && (
          <Pressable style={styles.clearFilter} onPress={() => setSelectedCat(null)}>
            <Ionicons name="close-circle" size={16} color={Colors.teal} />
            <Text style={styles.clearFilterText}>
              {CATEGORIES.find(c => c.id === selectedCat)?.label} • مسح الفلتر
            </Text>
          </Pressable>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {selectedCat ? CATEGORIES.find(c => c.id === selectedCat)?.label : 'جميع المتاجر'}
          </Text>
          {filteredStores.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="storefront-outline" size={48} color={Colors.text3} />
              <Text style={styles.emptyText}>لا توجد متاجر في هذا القسم</Text>
            </View>
          ) : (
            filteredStores.map(store => (
              <StoreCard
                key={store.id}
                store={store}
                onPress={() => router.push({ pathname: '/store/[id]', params: { id: store.id } })}
              />
            ))
          )}
        </View>
        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface2 },
  headerGrad: { paddingHorizontal: 20, paddingBottom: 20 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  greeting: { fontSize: 22, fontFamily: 'Cairo_700Bold', color: '#fff' },
  locationRow: { fontSize: 13, fontFamily: 'Cairo_400Regular', color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  notifBtn: {
    width: 42, height: 42, borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center', justifyContent: 'center',
  },
  searchBar: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: '#fff', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12,
  },
  searchInput: { flex: 1, fontSize: 15, fontFamily: 'Cairo_400Regular', color: Colors.text, textAlign: 'right' },
  scroll: { flex: 1 },
  section: { paddingHorizontal: 20, paddingTop: 20 },
  sectionTitle: { fontSize: 18, fontFamily: 'Cairo_700Bold', color: Colors.text, marginBottom: 14, textAlign: 'right' },
  catGrid: { gap: 0 },
  catCard: { flex: 1, alignItems: 'center', marginBottom: 14, paddingHorizontal: 4 },
  catIcon: { width: 56, height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  catLabel: { fontSize: 12, fontFamily: 'Cairo_600SemiBold', color: Colors.text, textAlign: 'center' },
  clearFilter: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    marginHorizontal: 20, marginTop: 4,
    backgroundColor: Colors.teal + '15', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8,
    alignSelf: 'flex-end',
  },
  clearFilterText: { fontSize: 13, fontFamily: 'Cairo_600SemiBold', color: Colors.teal },
  storeCard: {
    backgroundColor: '#fff', borderRadius: 16,
    marginBottom: 14, overflow: 'hidden',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3,
  },
  storeImagePlaceholder: {
    height: 100, backgroundColor: Colors.surface2,
    alignItems: 'center', justifyContent: 'center',
  },
  storeInfo: { padding: 14 },
  storeHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  storeName: { fontSize: 16, fontFamily: 'Cairo_700Bold', color: Colors.text, flex: 1, textAlign: 'right' },
  statusBadge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  statusText: { fontSize: 11, fontFamily: 'Cairo_600SemiBold' },
  storeStats: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 6, flexWrap: 'wrap', justifyContent: 'flex-end' },
  storeStat: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: Colors.text2 },
  statSep: { fontSize: 12, color: Colors.text3 },
  storeAddr: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: Colors.text3, textAlign: 'right' },
  emptyState: { alignItems: 'center', paddingVertical: 40, gap: 12 },
  emptyText: { fontSize: 15, fontFamily: 'Cairo_400Regular', color: Colors.text3 },
});

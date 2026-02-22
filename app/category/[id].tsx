import React, { useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, Pressable,
  Platform, TextInput, Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { Colors } from '@/constants/colors';
import { useApp } from '@/context/AppContext';

const CATEGORIES: Record<string, {
  label: string; icon: string; color: string; bg: string;
  gradient: [string, string];
}> = {
  restaurants: { label: 'مطاعم', icon: 'restaurant', color: '#EF4444', bg: '#FEE2E2', gradient: ['#EF4444', '#B91C1C'] },
  grocery: { label: 'بقالة وتسوق', icon: 'basket', color: '#22C55E', bg: '#DCFCE7', gradient: ['#22C55E', '#15803D'] },
  maintenance: { label: 'صيانة وخدمات', icon: 'construct', color: '#3B82F6', bg: '#DBEAFE', gradient: ['#3B82F6', '#1D4ED8'] },
  cars: { label: 'سيارات ونقل', icon: 'car', color: '#8B5CF6', bg: '#EDE9FE', gradient: ['#8B5CF6', '#6D28D9'] },
  gold: { label: 'ذهب ومجوهرات', icon: 'diamond', color: '#F59E0B', bg: '#FEF3C7', gradient: ['#F59E0B', '#B45309'] },
  hotels: { label: 'فنادق وإقامات', icon: 'bed', color: '#06B6D4', bg: '#CFFAFE', gradient: ['#06B6D4', '#0E7490'] },
  animals: { label: 'حيوانات وبيئة', icon: 'paw', color: '#F97316', bg: '#FFEDD5', gradient: ['#F97316', '#C2410C'] },
  engineering: { label: 'هندسة وأعمال', icon: 'hammer', color: '#64748B', bg: '#F1F5F9', gradient: ['#64748B', '#334155'] },
};

function StoreCard({ store, catColor, onPress }: { store: any; catColor: string; onPress: () => void }) {
  const isOpen = store.isOpen;
  return (
    <Pressable
      style={({ pressed }) => [styles.storeCard, { opacity: pressed ? 0.92 : 1 }]}
      onPress={onPress}
    >
      <View style={styles.storeImgWrap}>
        {store.image ? (
          <Image source={store.image} resizeMode="cover" style={styles.storeImg} />
        ) : (
          <View style={[styles.storeImgPlaceholder, { backgroundColor: catColor + '15' }]}>
            <Ionicons name="storefront" size={40} color={catColor} />
          </View>
        )}
        <View style={[styles.statusPill, { backgroundColor: isOpen ? '#DCFCE7' : '#FEE2E2' }]}>
          <View style={[styles.statusDot, { backgroundColor: isOpen ? Colors.success : Colors.error }]} />
          <Text style={[styles.statusText, { color: isOpen ? '#15803D' : '#DC2626' }]}>
            {isOpen ? 'مفتوح' : 'مغلق'}
          </Text>
        </View>
      </View>

      <View style={styles.storeContent}>
        <Text style={styles.storeName}>{store.nameAr}</Text>

        <View style={styles.storeStats}>
          <View style={[styles.statChip, { backgroundColor: Colors.warning + '15' }]}>
            <Ionicons name="star" size={12} color={Colors.warning} />
            <Text style={[styles.statText, { color: '#92400E' }]}>{store.rating}</Text>
          </View>
          <View style={styles.statChip}>
            <Ionicons name="time-outline" size={12} color={Colors.text3} />
            <Text style={styles.statText}>{store.deliveryTime} د</Text>
          </View>
          <View style={[styles.statChip, { backgroundColor: store.deliveryFee === 0 ? Colors.success + '12' : Colors.surface2 }]}>
            <Ionicons name="bicycle-outline" size={12} color={store.deliveryFee === 0 ? Colors.success : Colors.text3} />
            <Text style={[styles.statText, store.deliveryFee === 0 && { color: Colors.success }]}>
              {store.deliveryFee === 0 ? 'مجاني' : `${store.deliveryFee} د.ع`}
            </Text>
          </View>
        </View>

        <View style={styles.addressRow}>
          <Text style={styles.storeAddress} numberOfLines={1}>{store.address}</Text>
          <Ionicons name="location-outline" size={13} color={Colors.text3} />
        </View>
      </View>

      <View style={[styles.arrowWrap, { backgroundColor: catColor + '12' }]}>
        <Ionicons name="chevron-back" size={18} color={catColor} />
      </View>
    </Pressable>
  );
}

export default function CategoryScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { stores } = useApp();
  const [search, setSearch] = useState('');

  const cat = CATEGORIES[id] ?? { label: id, icon: 'apps', color: Colors.teal, bg: Colors.teal + '20', gradient: [Colors.teal, Colors.tealDark] as [string, string] };

  const categoryStores = stores.filter(s => {
    const matchCat = s.category === id;
    const matchSearch = !search || s.nameAr.includes(search) || s.name.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  const openCount = categoryStores.filter(s => s.isOpen).length;
  const topPad = Platform.OS === 'web' ? 67 : insets.top;

  return (
    <View style={styles.container}>
      <LinearGradient colors={cat.gradient} style={[styles.header, { paddingTop: topPad + 10 }]}>
        <View style={styles.headerRow}>
          <View style={styles.headerInfo}>
            <View style={styles.catIconWrap}>
              <Ionicons name={cat.icon as any} size={28} color="#fff" />
            </View>
            <View>
              <Text style={styles.catLabel}>{cat.label}</Text>
              <Text style={styles.catMeta}>{categoryStores.length} متجر • {openCount} مفتوح</Text>
            </View>
          </View>
          <Pressable style={styles.backBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-forward" size={22} color="#fff" />
          </Pressable>
        </View>

        <View style={styles.searchBar}>
          <Ionicons name="search" size={17} color={Colors.text3} />
          <TextInput
            style={styles.searchInput}
            placeholder={`ابحث في ${cat.label}...`}
            placeholderTextColor={Colors.text3}
            value={search}
            onChangeText={setSearch}
            textAlign="right"
          />
          {!!search && (
            <Pressable onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={17} color={Colors.text3} />
            </Pressable>
          )}
        </View>
      </LinearGradient>

      <FlatList
        data={categoryStores}
        keyExtractor={s => s.id}
        renderItem={({ item }) => (
          <StoreCard
            store={item}
            catColor={cat.color}
            onPress={() => router.push({ pathname: '/store/[id]', params: { id: item.id } })}
          />
        )}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.empty}>
            <View style={[styles.emptyIcon, { backgroundColor: cat.bg }]}>
              <Ionicons name={cat.icon as any} size={36} color={cat.color} />
            </View>
            <Text style={styles.emptyTitle}>
              {search ? 'لا توجد نتائج' : 'لا توجد متاجر'}
            </Text>
            <Text style={styles.emptyText}>
              {search ? 'جرب البحث بكلمات أخرى' : `لا توجد متاجر في قسم ${cat.label} حالياً`}
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface2 },
  header: { paddingHorizontal: 20, paddingBottom: 20 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  headerInfo: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  catIconWrap: {
    width: 52, height: 52, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center', justifyContent: 'center',
  },
  catLabel: { fontSize: 22, fontFamily: 'Cairo_700Bold', color: '#fff' },
  catMeta: { fontSize: 13, fontFamily: 'Cairo_400Regular', color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  backBtn: {
    width: 42, height: 42, borderRadius: 13, backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  searchBar: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: '#fff', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 11,
  },
  searchInput: { flex: 1, fontSize: 14, fontFamily: 'Cairo_400Regular', color: Colors.text },
  list: { padding: 16, gap: 14, paddingBottom: 50 },
  storeCard: {
    backgroundColor: '#fff', borderRadius: 18, overflow: 'hidden',
    flexDirection: 'row', alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.08, shadowRadius: 10, elevation: 4,
  },
  storeImgWrap: { width: 96, position: 'relative' },
  storeImg: { width: 96, height: 96 },
  storeImgPlaceholder: { width: 96, height: 96, alignItems: 'center', justifyContent: 'center' },
  statusPill: {
    position: 'absolute', bottom: 5, left: 5, right: 5,
    flexDirection: 'row', alignItems: 'center', gap: 3,
    borderRadius: 6, paddingHorizontal: 5, paddingVertical: 3, justifyContent: 'center',
  },
  statusDot: { width: 5, height: 5, borderRadius: 3 },
  statusText: { fontSize: 10, fontFamily: 'Cairo_700Bold' },
  storeContent: { flex: 1, padding: 12, gap: 5 },
  storeName: { fontSize: 15, fontFamily: 'Cairo_700Bold', color: Colors.text, textAlign: 'right' },
  storeStats: { flexDirection: 'row', gap: 5, flexWrap: 'wrap', justifyContent: 'flex-end' },
  statChip: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    backgroundColor: Colors.surface2, borderRadius: 8, paddingHorizontal: 7, paddingVertical: 3,
  },
  statText: { fontSize: 11, fontFamily: 'Cairo_600SemiBold', color: Colors.text2 },
  addressRow: { flexDirection: 'row', alignItems: 'center', gap: 3, justifyContent: 'flex-end' },
  storeAddress: { fontSize: 11, fontFamily: 'Cairo_400Regular', color: Colors.text3, flex: 1, textAlign: 'right' },
  arrowWrap: { width: 34, alignItems: 'center', justifyContent: 'center', alignSelf: 'stretch' },
  empty: { alignItems: 'center', paddingVertical: 60, gap: 14 },
  emptyIcon: { width: 80, height: 80, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontSize: 20, fontFamily: 'Cairo_700Bold', color: Colors.text },
  emptyText: { fontSize: 14, fontFamily: 'Cairo_400Regular', color: Colors.text3, textAlign: 'center', paddingHorizontal: 20 },
});

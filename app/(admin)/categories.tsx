import React, { useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, Pressable, Platform, Modal, TextInput,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/colors';
import * as Haptics from 'expo-haptics';

const INITIAL_CATS = [
  { id: 'restaurants', nameAr: 'مطاعم', icon: 'restaurant', color: '#EF4444', storesCount: 24, active: true },
  { id: 'grocery', nameAr: 'بقالة وتسوق', icon: 'basket', color: '#22C55E', storesCount: 18, active: true },
  { id: 'maintenance', nameAr: 'صيانة وخدمات منزلية', icon: 'construct', color: '#3B82F6', storesCount: 12, active: true },
  { id: 'cars', nameAr: 'سيارات ونقل', icon: 'car', color: '#8B5CF6', storesCount: 9, active: true },
  { id: 'gold', nameAr: 'ذهب ومجوهرات', icon: 'diamond', color: '#F59E0B', storesCount: 6, active: true },
  { id: 'hotels', nameAr: 'فنادق وإقامات', icon: 'bed', color: '#06B6D4', storesCount: 4, active: true },
  { id: 'animals', nameAr: 'حيوانات وبيئة', icon: 'paw', color: '#F97316', storesCount: 7, active: true },
  { id: 'engineering', nameAr: 'هندسة وأعمال', icon: 'hammer', color: '#64748B', storesCount: 5, active: false },
];

function CatCard({ cat, onToggle }: { cat: typeof INITIAL_CATS[0]; onToggle: () => void }) {
  return (
    <View style={styles.catCard}>
      <View style={[styles.catIcon, { backgroundColor: cat.color + '20' }]}>
        <Ionicons name={cat.icon as any} size={22} color={cat.color} />
      </View>
      <View style={styles.catInfo}>
        <Text style={styles.catName}>{cat.nameAr}</Text>
        <Text style={styles.catStores}>{cat.storesCount} متجر</Text>
      </View>
      <Pressable
        style={[styles.toggleBtn, { backgroundColor: cat.active ? Colors.success + '18' : Colors.error + '15' }]}
        onPress={onToggle}
      >
        <Text style={[styles.toggleText, { color: cat.active ? Colors.success : Colors.error }]}>
          {cat.active ? 'نشط' : 'معطل'}
        </Text>
      </Pressable>
    </View>
  );
}

export default function CategoriesScreen() {
  const insets = useSafeAreaInsets();
  const [cats, setCats] = useState(INITIAL_CATS);
  const [modalVisible, setModalVisible] = useState(false);
  const [newCat, setNewCat] = useState('');
  const topPad = Platform.OS === 'web' ? 67 : insets.top;

  const toggleCat = (id: string) => {
    setCats(prev => prev.map(c => c.id === id ? { ...c, active: !c.active } : c));
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const addCat = () => {
    if (!newCat.trim()) return;
    setCats(prev => [...prev, {
      id: `cat_${Date.now()}`,
      nameAr: newCat,
      icon: 'apps',
      color: Colors.teal,
      storesCount: 0,
      active: true,
    }]);
    setNewCat('');
    setModalVisible(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: topPad + 10 }]}>
        <View style={styles.headerRow}>
          <Pressable style={styles.addBtn} onPress={() => setModalVisible(true)}>
            <Ionicons name="add" size={18} color="#fff" />
            <Text style={styles.addBtnText}>إضافة</Text>
          </Pressable>
          <Text style={styles.title}>إدارة الأقسام</Text>
        </View>
        <Text style={styles.subtitle}>{cats.length} قسم • {cats.filter(c => c.active).length} نشط</Text>
      </View>

      <FlatList
        data={cats}
        keyExtractor={c => c.id}
        renderItem={({ item }) => <CatCard cat={item} onToggle={() => toggleCat(item.id)} />}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
      />

      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Pressable onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={22} color={Colors.text} />
              </Pressable>
              <Text style={styles.modalTitle}>قسم جديد</Text>
              <View style={{ width: 22 }} />
            </View>
            <View style={styles.modalBody}>
              <Text style={styles.inputLabel}>اسم القسم</Text>
              <TextInput
                style={styles.input}
                placeholder="أدخل اسم القسم..."
                placeholderTextColor={Colors.text3}
                value={newCat}
                onChangeText={setNewCat}
                textAlign="right"
              />
              <Pressable style={styles.submitBtn} onPress={addCat}>
                <Text style={styles.submitText}>إضافة القسم</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface2 },
  header: { backgroundColor: '#0B1929', paddingHorizontal: 20, paddingBottom: 20 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  title: { fontSize: 22, fontFamily: 'Cairo_700Bold', color: '#fff' },
  subtitle: { fontSize: 13, fontFamily: 'Cairo_400Regular', color: 'rgba(255,255,255,0.5)', textAlign: 'right' },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#7C3AED', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 8 },
  addBtnText: { fontSize: 14, fontFamily: 'Cairo_600SemiBold', color: '#fff' },
  list: { padding: 16, gap: 10, paddingBottom: 100 },
  catCard: {
    backgroundColor: '#fff', borderRadius: 14, padding: 14,
    flexDirection: 'row', alignItems: 'center', gap: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
  },
  catIcon: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  catInfo: { flex: 1 },
  catName: { fontSize: 15, fontFamily: 'Cairo_600SemiBold', color: Colors.text, textAlign: 'right' },
  catStores: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: Colors.text3, textAlign: 'right', marginTop: 2 },
  toggleBtn: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 6 },
  toggleText: { fontSize: 12, fontFamily: 'Cairo_700Bold' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingTop: 20, paddingBottom: 14,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  modalTitle: { fontSize: 18, fontFamily: 'Cairo_700Bold', color: Colors.text },
  modalBody: { padding: 20, gap: 12 },
  inputLabel: { fontSize: 14, fontFamily: 'Cairo_600SemiBold', color: Colors.text, textAlign: 'right' },
  input: {
    backgroundColor: Colors.surface2, borderRadius: 12, padding: 14,
    fontSize: 15, fontFamily: 'Cairo_400Regular', color: Colors.text,
  },
  submitBtn: {
    backgroundColor: '#7C3AED', borderRadius: 14, paddingVertical: 16,
    alignItems: 'center', marginTop: 4, marginBottom: 20,
  },
  submitText: { fontSize: 16, fontFamily: 'Cairo_700Bold', color: '#fff' },
});

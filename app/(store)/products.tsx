import React, { useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, Pressable, Platform, Modal, TextInput, ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/colors';
import { useApp, Product } from '@/context/AppContext';
import * as Haptics from 'expo-haptics';

const CATEGORIES = [
  { id: 'restaurants', label: 'مطاعم' },
  { id: 'grocery', label: 'بقالة' },
  { id: 'maintenance', label: 'صيانة' },
];

function ProductItem({ product, onToggle }: { product: Product; onToggle: () => void }) {
  return (
    <View style={styles.productCard}>
      <View style={styles.productIcon}>
        <Ionicons name="cube-outline" size={24} color={Colors.orange} />
      </View>
      <View style={styles.productInfo}>
        <Text style={styles.productName}>{product.nameAr}</Text>
        <Text style={styles.productDesc} numberOfLines={1}>{product.description}</Text>
        <Text style={styles.productPrice}>{product.price} د.ع</Text>
      </View>
      <Pressable
        style={[styles.toggleBtn, { backgroundColor: product.available ? Colors.success + '20' : Colors.error + '15' }]}
        onPress={onToggle}
      >
        <Ionicons name={product.available ? 'eye' : 'eye-off'} size={18} color={product.available ? Colors.success : Colors.error} />
        <Text style={[styles.toggleText, { color: product.available ? Colors.success : Colors.error }]}>
          {product.available ? 'متاح' : 'غير متاح'}
        </Text>
      </Pressable>
    </View>
  );
}

export default function ProductsScreen() {
  const insets = useSafeAreaInsets();
  const { products } = useApp();
  const [modalVisible, setModalVisible] = useState(false);
  const [localProducts, setLocalProducts] = useState(products.filter(p => p.storeId === 's1'));
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const topPad = Platform.OS === 'web' ? 67 : insets.top;

  const toggleProduct = (id: string) => {
    setLocalProducts(prev => prev.map(p => p.id === id ? { ...p, available: !p.available } : p));
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const addProduct = () => {
    if (!newName || !newPrice) return;
    const newP: Product = {
      id: `p_${Date.now()}`,
      name: newName,
      nameAr: newName,
      price: parseFloat(newPrice) || 0,
      description: newDesc,
      category: 'restaurants',
      storeId: 's1',
      available: true,
    };
    setLocalProducts(prev => [...prev, newP]);
    setNewName(''); setNewPrice(''); setNewDesc('');
    setModalVisible(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: topPad + 10 }]}>
        <View style={styles.headerRow}>
          <Pressable style={styles.addBtn} onPress={() => setModalVisible(true)}>
            <Ionicons name="add" size={20} color="#fff" />
            <Text style={styles.addBtnText}>إضافة منتج</Text>
          </Pressable>
          <Text style={styles.title}>المنتجات</Text>
        </View>
        <Text style={styles.subtitle}>{localProducts.length} منتج • {localProducts.filter(p => p.available).length} متاح</Text>
      </View>

      <FlatList
        data={localProducts}
        keyExtractor={p => p.id}
        renderItem={({ item }) => <ProductItem product={item} onToggle={() => toggleProduct(item.id)} />}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="cube-outline" size={56} color={Colors.text3} />
            <Text style={styles.emptyText}>لا توجد منتجات بعد</Text>
            <Pressable style={styles.addFirst} onPress={() => setModalVisible(true)}>
              <Text style={styles.addFirstText}>أضف أول منتج</Text>
            </Pressable>
          </View>
        }
      />

      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Pressable onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={22} color={Colors.text} />
              </Pressable>
              <Text style={styles.modalTitle}>إضافة منتج جديد</Text>
              <View style={{ width: 22 }} />
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              <Text style={styles.inputLabel}>اسم المنتج</Text>
              <TextInput
                style={styles.input}
                placeholder="أدخل اسم المنتج..."
                placeholderTextColor={Colors.text3}
                value={newName}
                onChangeText={setNewName}
                textAlign="right"
              />
              <Text style={styles.inputLabel}>السعر (د.ع)</Text>
              <TextInput
                style={styles.input}
                placeholder="0"
                placeholderTextColor={Colors.text3}
                value={newPrice}
                onChangeText={setNewPrice}
                keyboardType="numeric"
                textAlign="right"
              />
              <Text style={styles.inputLabel}>الوصف</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="وصف المنتج..."
                placeholderTextColor={Colors.text3}
                value={newDesc}
                onChangeText={setNewDesc}
                multiline
                numberOfLines={3}
                textAlign="right"
              />

              <Pressable style={styles.submitBtn} onPress={addProduct}>
                <Ionicons name="checkmark-circle" size={20} color="#fff" />
                <Text style={styles.submitText}>إضافة المنتج</Text>
              </Pressable>
              <View style={{ height: 40 }} />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface2 },
  header: { backgroundColor: '#0C4A6E', paddingHorizontal: 20, paddingBottom: 20 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  title: { fontSize: 22, fontFamily: 'Cairo_700Bold', color: '#fff' },
  subtitle: { fontSize: 13, fontFamily: 'Cairo_400Regular', color: 'rgba(255,255,255,0.5)', textAlign: 'right' },
  addBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: Colors.orange, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 8,
  },
  addBtnText: { fontSize: 14, fontFamily: 'Cairo_600SemiBold', color: '#fff' },
  list: { padding: 16, gap: 12, paddingBottom: 100 },
  productCard: {
    backgroundColor: '#fff', borderRadius: 14, padding: 14,
    flexDirection: 'row', alignItems: 'center', gap: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
  },
  productIcon: {
    width: 48, height: 48, borderRadius: 12,
    backgroundColor: Colors.orange + '15', alignItems: 'center', justifyContent: 'center',
  },
  productInfo: { flex: 1 },
  productName: { fontSize: 15, fontFamily: 'Cairo_600SemiBold', color: Colors.text, textAlign: 'right' },
  productDesc: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: Colors.text3, textAlign: 'right', marginTop: 2 },
  productPrice: { fontSize: 14, fontFamily: 'Cairo_700Bold', color: Colors.orange, marginTop: 4, textAlign: 'right' },
  toggleBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 10,
    paddingHorizontal: 10, paddingVertical: 8,
  },
  toggleText: { fontSize: 12, fontFamily: 'Cairo_600SemiBold' },
  empty: { alignItems: 'center', paddingVertical: 80, gap: 12 },
  emptyText: { fontSize: 15, fontFamily: 'Cairo_400Regular', color: Colors.text3 },
  addFirst: { backgroundColor: Colors.orange, borderRadius: 12, paddingHorizontal: 24, paddingVertical: 12 },
  addFirstText: { fontSize: 14, fontFamily: 'Cairo_700Bold', color: '#fff' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingTop: 20, paddingBottom: 14,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  modalTitle: { fontSize: 18, fontFamily: 'Cairo_700Bold', color: Colors.text },
  modalBody: { padding: 20 },
  inputLabel: { fontSize: 14, fontFamily: 'Cairo_600SemiBold', color: Colors.text, textAlign: 'right', marginBottom: 8 },
  input: {
    backgroundColor: Colors.surface2, borderRadius: 12, padding: 14,
    fontSize: 15, fontFamily: 'Cairo_400Regular', color: Colors.text, marginBottom: 16,
  },
  textArea: { minHeight: 80, textAlignVertical: 'top' },
  submitBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: Colors.orange, borderRadius: 14, paddingVertical: 16, marginTop: 4,
  },
  submitText: { fontSize: 16, fontFamily: 'Cairo_700Bold', color: '#fff' },
});

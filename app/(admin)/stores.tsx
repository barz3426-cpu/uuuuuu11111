import React, { useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, Pressable, Platform, Alert, Modal, TextInput, ScrollView, Switch
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/query-client';
import { Colors } from '@/constants/colors';
import { Store, Product } from '@/context/AppContext';
import { User } from '@/context/AuthContext';

export default function AdminStores() {
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const [selectedStore, setSelectedStore] = useState<Store | null>(null);
  const [showAddStore, setShowAddStore] = useState(false);
  const [showStoreDetails, setShowStoreDetails] = useState(false);
  const [showAddProduct, setShowAddProduct] = useState(false);

  const [newStore, setNewStore] = useState({
    name: '',
    nameAr: '',
    category: 'restaurants',
    address: '',
    deliveryFee: '5',
    deliveryTime: '30-45',
    ownerId: '',
  });

  const [newProduct, setNewProduct] = useState({
    name: '',
    nameAr: '',
    price: '',
    description: '',
    category: '',
  });

  const { data: stores = [] } = useQuery<Store[]>({
    queryKey: ['/api/stores'],
  });

  const { data: users = [] } = useQuery<User[]>({
    queryKey: ['/api/users'],
  });

  const { data: products = [] } = useQuery<Product[]>({
    queryKey: ['/api/products', selectedStore?.id],
    enabled: !!selectedStore,
  });

  const drivers = users.filter(u => u.role === 'driver');

  const createStoreMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest('POST', '/api/stores', data);
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['/api/stores'] });
      setShowAddStore(false);
      setNewStore({ name: '', nameAr: '', category: 'restaurants', address: '', deliveryFee: '5', deliveryTime: '30-45', ownerId: '' });
    },
  });

  const updateStoreMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Store> }) => {
      const res = await apiRequest('PUT', `/api/stores/${id}`, data);
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['/api/stores'] }),
  });

  const addProductMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest('POST', '/api/products', { ...data, storeId: selectedStore?.id });
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['/api/products', selectedStore?.id] });
      setShowAddProduct(false);
      setNewProduct({ name: '', nameAr: '', price: '', description: '', category: '' });
    },
  });

  const deleteProductMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest('DELETE', `/api/products/${id}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['/api/products', selectedStore?.id] }),
  });

  const renderStore = ({ item }: { item: Store }) => (
    <Pressable 
      style={styles.storeCard} 
      onPress={() => {
        setSelectedStore(item);
        setShowStoreDetails(true);
      }}
    >
      <View style={styles.storeHeader}>
        <View style={styles.storeInfo}>
          <Text style={styles.storeName}>{item.nameAr}</Text>
          <Text style={styles.storeCategory}>{item.category}</Text>
        </View>
        <Switch 
          value={item.isOpen} 
          onValueChange={(val) => updateStoreMutation.mutate({ id: item.id, data: { isOpen: val } })}
          trackColor={{ false: '#cbd5e1', true: Colors.teal + '80' }}
          thumbColor={item.isOpen ? Colors.teal : '#f4f4f5'}
        />
      </View>
      <View style={styles.storeFooter}>
        <View style={styles.storeStat}>
          <Ionicons name="location-outline" size={14} color={Colors.text3} />
          <Text style={styles.storeStatText}>{item.address}</Text>
        </View>
        <View style={styles.storeStat}>
          <Ionicons name="bicycle-outline" size={14} color={Colors.text3} />
          <Text style={styles.storeStatText}>{item.deliveryFee} ر.س</Text>
        </View>
      </View>
    </Pressable>
  );

  return (
    <View style={[styles.container, { paddingTop: Platform.OS === 'web' ? 67 : insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.title}>إدارة المتاجر</Text>
        <Pressable style={styles.addBtn} onPress={() => setShowAddStore(true)}>
          <Ionicons name="add" size={24} color="#fff" />
          <Text style={styles.addBtnText}>إضافة متجر</Text>
        </Pressable>
      </View>

      <FlatList
        data={stores}
        renderItem={renderStore}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="storefront-outline" size={64} color={Colors.text3} />
            <Text style={styles.emptyText}>لا توجد متاجر</Text>
          </View>
        }
      />

      {/* Add Store Modal */}
      <Modal visible={showAddStore} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>إضافة متجر جديد</Text>
              <Pressable onPress={() => setShowAddStore(false)}>
                <Ionicons name="close" size={24} color={Colors.text} />
              </Pressable>
            </View>
            <ScrollView style={styles.modalForm}>
              <Text style={styles.label}>اسم المتجر (عربي)</Text>
              <TextInput 
                style={styles.input} 
                value={newStore.nameAr} 
                onChangeText={t => setNewStore(p => ({...p, nameAr: t}))}
                placeholder="مثال: مطعم النيل"
                textAlign="right"
              />
              <Text style={styles.label}>العنوان</Text>
              <TextInput 
                style={styles.input} 
                value={newStore.address} 
                onChangeText={t => setNewStore(p => ({...p, address: t}))}
                placeholder="مثال: الرياض، حي الملقا"
                textAlign="right"
              />
              <Text style={styles.label}>رسوم التوصيل</Text>
              <TextInput 
                style={styles.input} 
                value={newStore.deliveryFee} 
                onChangeText={t => setNewStore(p => ({...p, deliveryFee: t}))}
                placeholder="5"
                keyboardType="numeric"
                textAlign="right"
              />
              <Text style={styles.label}>المالك (اختياري)</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginBottom: 16 }}>
                {drivers.map(d => (
                  <Pressable 
                    key={d.id} 
                    style={[styles.ownerChip, newStore.ownerId === d.id && styles.activeOwnerChip]}
                    onPress={() => setNewStore(p => ({...p, ownerId: d.id}))}
                  >
                    <Text style={[styles.ownerChipText, newStore.ownerId === d.id && styles.activeOwnerChipText]}>{d.name}</Text>
                  </Pressable>
                ))}
              </ScrollView>
              <Pressable 
                style={styles.submitBtn} 
                onPress={() => createStoreMutation.mutate(newStore)}
              >
                <Text style={styles.submitBtnText}>حفظ</Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Store Details / Products Modal */}
      <Modal visible={showStoreDetails} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { height: '90%' }]}>
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderLeft}>
                <Pressable style={styles.addIconBtn} onPress={() => setShowAddProduct(true)}>
                  <Ionicons name="add-circle" size={28} color={Colors.teal} />
                </Pressable>
              </View>
              <Text style={styles.modalTitle}>{selectedStore?.nameAr}</Text>
              <Pressable onPress={() => setShowStoreDetails(false)}>
                <Ionicons name="close" size={24} color={Colors.text} />
              </Pressable>
            </View>
            
            <FlatList
              data={products}
              keyExtractor={item => item.id}
              contentContainerStyle={{ padding: 16, gap: 12 }}
              renderItem={({ item }) => (
                <View style={styles.productCard}>
                  <View style={styles.productInfo}>
                    <Text style={styles.productName}>{item.nameAr}</Text>
                    <Text style={styles.productPrice}>{item.price} ر.س</Text>
                  </View>
                  <Pressable 
                    onPress={() => {
                      Alert.alert('حذف المنتج', 'هل أنت متأكد؟', [
                        { text: 'إلغاء', style: 'cancel' },
                        { text: 'حذف', style: 'destructive', onPress: () => deleteProductMutation.mutate(item.id) }
                      ]);
                    }}
                  >
                    <Ionicons name="trash-outline" size={20} color={Colors.error} />
                  </Pressable>
                </View>
              )}
              ListEmptyComponent={
                <View style={styles.empty}>
                  <Text style={styles.emptyText}>لا توجد منتجات</Text>
                </View>
              }
            />
          </View>
        </View>
      </Modal>

      {/* Add Product Modal */}
      <Modal visible={showAddProduct} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxHeight: '60%' }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>إضافة منتج</Text>
              <Pressable onPress={() => setShowAddProduct(false)}>
                <Ionicons name="close" size={24} color={Colors.text} />
              </Pressable>
            </View>
            <ScrollView style={styles.modalForm}>
              <Text style={styles.label}>الاسم (عربي)</Text>
              <TextInput 
                style={styles.input} 
                value={newProduct.nameAr} 
                onChangeText={t => setNewProduct(p => ({...p, nameAr: t}))}
                textAlign="right"
              />
              <Text style={styles.label}>السعر</Text>
              <TextInput 
                style={styles.input} 
                value={newProduct.price} 
                onChangeText={t => setNewProduct(p => ({...p, price: t}))}
                keyboardType="numeric"
                textAlign="right"
              />
              <Pressable 
                style={styles.submitBtn} 
                onPress={() => addProductMutation.mutate(newProduct)}
              >
                <Text style={styles.submitBtnText}>إضافة</Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface2 },
  header: { 
    flexDirection: 'row-reverse', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    padding: 20, 
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  title: { fontSize: 20, fontFamily: 'Cairo_700Bold', color: Colors.text },
  addBtn: { 
    flexDirection: 'row-reverse', 
    alignItems: 'center', 
    backgroundColor: Colors.teal, 
    paddingHorizontal: 12, 
    paddingVertical: 8, 
    borderRadius: 8,
    gap: 4
  },
  addBtnText: { color: '#fff', fontFamily: 'Cairo_600SemiBold', fontSize: 13 },
  list: { padding: 16, gap: 12 },
  storeCard: { 
    backgroundColor: '#fff', 
    borderRadius: 16, 
    padding: 16, 
    gap: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
  },
  storeHeader: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center' },
  storeInfo: { alignItems: 'flex-end' },
  storeName: { fontSize: 16, fontFamily: 'Cairo_700Bold', color: Colors.text },
  storeCategory: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: Colors.text3 },
  storeFooter: { flexDirection: 'row-reverse', gap: 16, borderTopWidth: 1, borderTopColor: Colors.border, paddingTop: 12 },
  storeStat: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4 },
  storeStatText: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: Colors.text2 },
  empty: { alignItems: 'center', justifyContent: 'center', paddingVertical: 60, gap: 12 },
  emptyText: { fontSize: 16, fontFamily: 'Cairo_600SemiBold', color: Colors.text3 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingBottom: 40, maxHeight: '90%' },
  modalHeader: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: Colors.border },
  modalHeaderLeft: { flexDirection: 'row', alignItems: 'center' },
  addIconBtn: { padding: 4 },
  modalTitle: { fontSize: 18, fontFamily: 'Cairo_700Bold', color: Colors.text },
  modalForm: { padding: 20 },
  label: { fontSize: 14, fontFamily: 'Cairo_600SemiBold', color: Colors.text, marginBottom: 8, textAlign: 'right' },
  input: { 
    backgroundColor: Colors.surface2, 
    borderRadius: 12, 
    padding: 12, 
    marginBottom: 16, 
    fontFamily: 'Cairo_400Regular',
    borderWidth: 1,
    borderColor: Colors.border
  },
  submitBtn: { backgroundColor: Colors.teal, borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 10 },
  submitBtnText: { color: '#fff', fontSize: 16, fontFamily: 'Cairo_700Bold' },
  ownerChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: Colors.surface3 },
  activeOwnerChip: { backgroundColor: Colors.teal },
  ownerChipText: { fontSize: 12, fontFamily: 'Cairo_600SemiBold', color: Colors.text2 },
  activeOwnerChipText: { color: '#fff' },
  productCard: { 
    flexDirection: 'row-reverse', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    backgroundColor: Colors.surface2, 
    padding: 12, 
    borderRadius: 12 
  },
  productInfo: { alignItems: 'flex-end' },
  productName: { fontSize: 14, fontFamily: 'Cairo_600SemiBold', color: Colors.text },
  productPrice: { fontSize: 12, fontFamily: 'Cairo_700Bold', color: Colors.teal },
});

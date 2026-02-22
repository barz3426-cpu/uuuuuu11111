import React, { useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, Pressable, Platform, Alert, ScrollView
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/query-client';
import { Colors } from '@/constants/colors';
import { Order, OrderStatus } from '@/context/AppContext';

type OrderFilter = 'all' | 'pending' | 'active' | 'completed' | 'cancelled';

export default function AdminOrders() {
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const [filter, setFilter] = useState<OrderFilter>('all');

  const { data: orders = [] } = useQuery<Order[]>({
    queryKey: ['/api/orders'],
  });

  const cancelMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest('PUT', `/api/orders/${id}/cancel`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['/api/orders'] }),
  });

  const getFilteredOrders = () => {
    if (filter === 'all') return orders;
    if (filter === 'pending') return orders.filter(o => o.status === 'pending');
    if (filter === 'active') return orders.filter(o => ['accepted', 'preparing', 'out_for_delivery'].includes(o.status));
    if (filter === 'completed') return orders.filter(o => o.status === 'delivered');
    if (filter === 'cancelled') return orders.filter(o => o.status === 'cancelled' || o.status === 'rejected');
    return orders;
  };

  const handleCancelOrder = (order: Order) => {
    Alert.alert(
      'إلغاء الطلب',
      'هل أنت متأكد من رغبتك في إلغاء هذا الطلب؟',
      [
        { text: 'تراجع', style: 'cancel' },
        { 
          text: 'تأكيد الإلغاء', 
          style: 'destructive',
          onPress: () => cancelMutation.mutate(order.id) 
        }
      ]
    );
  };

  const renderOrder = ({ item }: { item: Order }) => (
    <View style={styles.orderCard}>
      <View style={styles.orderHeader}>
        <View style={styles.orderInfo}>
          <Text style={styles.orderId}>طلب #{item.id.slice(-6).toUpperCase()}</Text>
          <Text style={styles.orderDate}>{new Date(item.createdAt).toLocaleString('ar-SA')}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) + '20' }]}>
          <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>{getStatusLabel(item.status)}</Text>
        </View>
      </View>

      <View style={styles.orderDetails}>
        <View style={styles.detailRow}>
          <Ionicons name="storefront-outline" size={16} color={Colors.text3} />
          <Text style={styles.detailText}>{item.storeName}</Text>
        </View>
        <View style={styles.detailRow}>
          <Ionicons name="location-outline" size={16} color={Colors.text3} />
          <Text style={styles.detailText}>{item.address}</Text>
        </View>
        <View style={styles.detailRow}>
          <Ionicons name="cart-outline" size={16} color={Colors.text3} />
          <Text style={styles.detailText}>{item.items.length} منتجات</Text>
        </View>
      </View>

      <View style={styles.orderFooter}>
        <Text style={styles.totalPrice}>{item.total} د.ع</Text>
        {['pending', 'accepted', 'preparing', 'out_for_delivery'].includes(item.status) && (
          <Pressable style={styles.cancelBtn} onPress={() => handleCancelOrder(item)}>
            <Text style={styles.cancelBtnText}>إلغاء الطلب</Text>
          </Pressable>
        )}
      </View>
    </View>
  );

  return (
    <View style={[styles.container, { paddingTop: Platform.OS === 'web' ? 67 : insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.title}>إدارة الطلبات</Text>
      </View>

      <View style={styles.filterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          <FilterChip label="الكل" active={filter === 'all'} onPress={() => setFilter('all')} />
          <FilterChip label="قيد الانتظار" active={filter === 'pending'} onPress={() => setFilter('pending')} />
          <FilterChip label="نشطة" active={filter === 'active'} onPress={() => setFilter('active')} />
          <FilterChip label="مكتملة" active={filter === 'completed'} onPress={() => setFilter('completed')} />
          <FilterChip label="ملغاة" active={filter === 'cancelled'} onPress={() => setFilter('cancelled')} />
        </ScrollView>
      </View>

      <FlatList
        data={getFilteredOrders()}
        renderItem={renderOrder}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="receipt-outline" size={64} color={Colors.text3} />
            <Text style={styles.emptyText}>لا توجد طلبات</Text>
          </View>
        }
      />
    </View>
  );
}

function FilterChip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable 
      style={[styles.chip, active && styles.activeChip]} 
      onPress={onPress}
    >
      <Text style={[styles.chipText, active && styles.activeChipText]}>{label}</Text>
    </Pressable>
  );
}

const getStatusLabel = (status: OrderStatus) => {
  switch (status) {
    case 'pending': return 'انتظار';
    case 'accepted': return 'مقبول';
    case 'preparing': return 'تجهيز';
    case 'out_for_delivery': return 'توصيل';
    case 'delivered': return 'تم التسليم';
    case 'cancelled': return 'ملغي';
    case 'rejected': return 'مرفوض';
    default: return status;
  }
};

const getStatusColor = (status: OrderStatus) => {
  switch (status) {
    case 'pending': return Colors.warning;
    case 'delivered': return Colors.success;
    case 'cancelled':
    case 'rejected': return Colors.error;
    default: return '#3B82F6';
  }
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface2 },
  header: { 
    padding: 20, 
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  title: { fontSize: 20, fontFamily: 'Cairo_700Bold', color: Colors.text, textAlign: 'right' },
  filterContainer: { backgroundColor: '#fff', paddingVertical: 12 },
  filterScroll: { paddingHorizontal: 16, flexDirection: 'row-reverse', gap: 8 },
  chip: { paddingHorizontal: 16, paddingVertical: 6, borderRadius: 20, backgroundColor: Colors.surface3 },
  activeChip: { backgroundColor: Colors.teal },
  chipText: { fontSize: 13, fontFamily: 'Cairo_600SemiBold', color: Colors.text2 },
  activeChipText: { color: '#fff' },
  list: { padding: 16, gap: 12 },
  orderCard: { 
    backgroundColor: '#fff', 
    borderRadius: 16, 
    padding: 16, 
    gap: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
  },
  orderHeader: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center' },
  orderInfo: { alignItems: 'flex-end' },
  orderId: { fontSize: 15, fontFamily: 'Cairo_700Bold', color: Colors.text },
  orderDate: { fontSize: 11, fontFamily: 'Cairo_400Regular', color: Colors.text3 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusText: { fontSize: 11, fontFamily: 'Cairo_700Bold' },
  orderDetails: { gap: 8, paddingVertical: 12, borderTopWidth: 1, borderBottomWidth: 1, borderColor: Colors.surface2 },
  detailRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8 },
  detailText: { fontSize: 13, fontFamily: 'Cairo_400Regular', color: Colors.text2 },
  orderFooter: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center' },
  totalPrice: { fontSize: 18, fontFamily: 'Cairo_700Bold', color: Colors.teal },
  cancelBtn: { backgroundColor: Colors.error + '15', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  cancelBtnText: { color: Colors.error, fontSize: 13, fontFamily: 'Cairo_700Bold' },
  empty: { alignItems: 'center', justifyContent: 'center', paddingVertical: 60, gap: 12 },
  emptyText: { fontSize: 16, fontFamily: 'Cairo_600SemiBold', color: Colors.text3 },
});

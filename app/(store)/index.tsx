import React, { useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, Pressable, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '@/constants/colors';
import { useApp, Order, OrderStatus } from '@/context/AppContext';
import * as Haptics from 'expo-haptics';

const STATUS_CONFIG: Record<OrderStatus, { label: string; color: string; bg: string }> = {
  pending: { label: 'قيد الانتظار', color: '#F59E0B', bg: '#FEF3C7' },
  accepted: { label: 'مقبول', color: '#3B82F6', bg: '#DBEAFE' },
  preparing: { label: 'قيد التحضير', color: '#8B5CF6', bg: '#EDE9FE' },
  out_for_delivery: { label: 'في الطريق', color: '#06B6D4', bg: '#CFFAFE' },
  delivered: { label: 'تم التوصيل', color: '#22C55E', bg: '#DCFCE7' },
  rejected: { label: 'مرفوض', color: '#EF4444', bg: '#FEE2E2' },
  cancelled: { label: 'ملغي', color: '#6B7280', bg: '#F3F4F6' },
};

function OrderCard({ order, onAccept, onReject, onPrepare }: {
  order: Order;
  onAccept: () => void;
  onReject: () => void;
  onPrepare: () => void;
}) {
  const cfg = STATUS_CONFIG[order.status];
  const date = new Date(order.createdAt);
  const dateStr = date.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' });

  return (
    <View style={styles.card}>
      <View style={styles.cardHead}>
        <View style={[styles.statusBadge, { backgroundColor: cfg.bg }]}>
          <Text style={[styles.statusText, { color: cfg.color }]}>{cfg.label}</Text>
        </View>
        <Text style={styles.orderId}>#{order.id.slice(-6)}</Text>
        <Text style={styles.orderTime}>{dateStr}</Text>
      </View>

      <View style={styles.itemsSection}>
        {order.items.map((item, i) => (
          <View key={i} style={styles.itemRow}>
            <Text style={styles.itemQty}>×{item.quantity}</Text>
            <Text style={styles.itemName}>{item.product.nameAr}</Text>
            <Text style={styles.itemPrice}>{item.product.price * item.quantity} د.ع</Text>
          </View>
        ))}
      </View>

      <View style={styles.cardFooter}>
        <View style={styles.addressRow}>
          <Ionicons name="location-outline" size={14} color={Colors.text3} />
          <Text style={styles.address} numberOfLines={1}>{order.address}</Text>
        </View>
        <Text style={styles.total}>{order.total} د.ع</Text>
      </View>

      {order.status === 'pending' && (
        <View style={styles.actions}>
          <Pressable style={styles.rejectBtn} onPress={onReject}>
            <Ionicons name="close" size={18} color={Colors.error} />
            <Text style={styles.rejectText}>رفض</Text>
          </Pressable>
          <Pressable style={styles.acceptBtn} onPress={onAccept}>
            <Ionicons name="checkmark" size={18} color="#fff" />
            <Text style={styles.acceptText}>قبول</Text>
          </Pressable>
        </View>
      )}

      {order.status === 'accepted' && (
        <Pressable style={styles.prepareBtn} onPress={onPrepare}>
          <Ionicons name="restaurant" size={16} color="#fff" />
          <Text style={styles.prepareBtnText}>بدء التحضير</Text>
        </Pressable>
      )}
    </View>
  );
}

export default function StoreOrdersScreen() {
  const insets = useSafeAreaInsets();
  const { orders, updateOrderStatus } = useApp();
  const [tab, setTab] = useState<'active' | 'done'>('active');
  const topPad = Platform.OS === 'web' ? 67 : insets.top;

  const activeOrders = orders.filter(o => ['pending', 'accepted', 'preparing'].includes(o.status));
  const doneOrders = orders.filter(o => ['delivered', 'rejected', 'out_for_delivery'].includes(o.status));
  const displayed = tab === 'active' ? activeOrders : doneOrders;

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#CC4A1A', '#FF6B35']} style={[styles.header, { paddingTop: topPad + 10 }]}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.title}>لوحة المتجر</Text>
            <Text style={styles.subtitle}>مطعم البركة</Text>
          </View>
          <View style={styles.openBadge}>
            <View style={styles.dot} />
            <Text style={styles.openText}>مفتوح</Text>
          </View>
        </View>
        <View style={styles.tabRow}>
          <Pressable style={[styles.tab, tab === 'active' && styles.activeTab]} onPress={() => setTab('active')}>
            <Text style={[styles.tabText, tab === 'active' && styles.activeTabText]}>نشطة ({activeOrders.length})</Text>
          </Pressable>
          <Pressable style={[styles.tab, tab === 'done' && styles.activeTab]} onPress={() => setTab('done')}>
            <Text style={[styles.tabText, tab === 'done' && styles.activeTabText]}>مكتملة ({doneOrders.length})</Text>
          </Pressable>
        </View>
      </LinearGradient>

      <FlatList
        data={displayed}
        keyExtractor={o => o.id}
        renderItem={({ item }) => (
          <OrderCard
            order={item}
            onAccept={() => {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              updateOrderStatus(item.id, 'accepted');
            }}
            onReject={() => {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
              updateOrderStatus(item.id, 'rejected');
            }}
            onPrepare={() => updateOrderStatus(item.id, 'preparing')}
          />
        )}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="clipboard-outline" size={56} color={Colors.text3} />
            <Text style={styles.emptyText}>{tab === 'active' ? 'لا توجد طلبات نشطة حالياً' : 'لا توجد طلبات مكتملة'}</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface2 },
  header: { paddingHorizontal: 20, paddingBottom: 16 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  title: { fontSize: 22, fontFamily: 'Cairo_700Bold', color: '#fff' },
  subtitle: { fontSize: 13, fontFamily: 'Cairo_400Regular', color: 'rgba(255,255,255,0.7)' },
  openBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 6 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#22C55E' },
  openText: { fontSize: 13, fontFamily: 'Cairo_600SemiBold', color: '#fff' },
  tabRow: { flexDirection: 'row', gap: 8 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.15)' },
  activeTab: { backgroundColor: '#fff' },
  tabText: { fontSize: 14, fontFamily: 'Cairo_600SemiBold', color: 'rgba(255,255,255,0.8)' },
  activeTabText: { color: Colors.orange },
  list: { padding: 16, gap: 12, paddingBottom: 100 },
  card: {
    backgroundColor: '#fff', borderRadius: 16, padding: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3,
  },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  statusBadge: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  statusText: { fontSize: 12, fontFamily: 'Cairo_600SemiBold' },
  orderId: { flex: 1, fontSize: 13, fontFamily: 'Cairo_600SemiBold', color: Colors.text2, textAlign: 'center' },
  orderTime: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: Colors.text3 },
  itemsSection: { borderTopWidth: 1, borderTopColor: Colors.border, paddingTop: 12, gap: 8, marginBottom: 12 },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  itemQty: { fontSize: 13, fontFamily: 'Cairo_700Bold', color: Colors.orange, minWidth: 28, textAlign: 'center' },
  itemName: { flex: 1, fontSize: 14, fontFamily: 'Cairo_400Regular', color: Colors.text, textAlign: 'right' },
  itemPrice: { fontSize: 13, fontFamily: 'Cairo_600SemiBold', color: Colors.text2 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: Colors.border, paddingTop: 10 },
  addressRow: { flexDirection: 'row', alignItems: 'center', gap: 4, flex: 1 },
  address: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: Colors.text3, flex: 1, textAlign: 'right' },
  total: { fontSize: 18, fontFamily: 'Cairo_700Bold', color: Colors.text },
  actions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  rejectBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    backgroundColor: Colors.error + '15', borderRadius: 12, paddingVertical: 12,
  },
  rejectText: { fontSize: 14, fontFamily: 'Cairo_700Bold', color: Colors.error },
  acceptBtn: {
    flex: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    backgroundColor: Colors.success, borderRadius: 12, paddingVertical: 12,
  },
  acceptText: { fontSize: 14, fontFamily: 'Cairo_700Bold', color: '#fff' },
  prepareBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    backgroundColor: Colors.orange, borderRadius: 12, paddingVertical: 12, marginTop: 12,
  },
  prepareBtnText: { fontSize: 14, fontFamily: 'Cairo_700Bold', color: '#fff' },
  empty: { alignItems: 'center', paddingVertical: 60, gap: 12 },
  emptyText: { fontSize: 15, fontFamily: 'Cairo_400Regular', color: Colors.text3 },
});

import React from 'react';
import {
  View, Text, StyleSheet, FlatList, Pressable, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/colors';
import { useRouter } from 'expo-router';
import { useApp, Order, OrderStatus } from '@/context/AppContext';

const STATUS_CONFIG: Record<OrderStatus, { label: string; color: string; bg: string; icon: string }> = {
  pending: { label: 'قيد الانتظار', color: '#F59E0B', bg: '#FEF3C7', icon: 'time' },
  accepted: { label: 'تم القبول', color: '#3B82F6', bg: '#DBEAFE', icon: 'checkmark-circle' },
  preparing: { label: 'قيد التحضير', color: '#8B5CF6', bg: '#EDE9FE', icon: 'restaurant' },
  out_for_delivery: { label: 'في الطريق', color: '#06B6D4', bg: '#CFFAFE', icon: 'bicycle' },
  delivered: { label: 'تم التوصيل', color: '#22C55E', bg: '#DCFCE7', icon: 'checkmark-done-circle' },
  rejected: { label: 'مرفوض', color: '#EF4444', bg: '#FEE2E2', icon: 'close-circle' },
  cancelled: { label: 'ملغي', color: '#EF4444', bg: '#FEE2E2', icon: 'close-circle' },
};

function OrderCard({ order }: { order: Order }) {
  const router = useRouter();
  const cfg = STATUS_CONFIG[order.status];
  const date = new Date(order.createdAt);
  const dateStr = date.toLocaleDateString('ar-SA', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={[styles.statusBadge, { backgroundColor: cfg.bg }]}>
          <Ionicons name={cfg.icon as any} size={14} color={cfg.color} />
          <Text style={[styles.statusText, { color: cfg.color }]}>{cfg.label}</Text>
        </View>
        <Text style={styles.orderDate}>{dateStr}</Text>
      </View>

      <Text style={styles.storeName}>{order.storeName}</Text>

      <View style={styles.itemsList}>
        {order.items.slice(0, 3).map((item, i) => (
          <Text key={i} style={styles.itemText}>
            {item.product.nameAr} × {item.quantity}
          </Text>
        ))}
        {order.items.length > 3 && (
          <Text style={styles.moreItems}>+{order.items.length - 3} عناصر أخرى</Text>
        )}
      </View>

      <View style={styles.cardFooter}>
        <Text style={styles.totalLabel}>الإجمالي</Text>
        <Text style={styles.totalAmount}>{order.total} د.ع</Text>
      </View>

      {order.status === 'out_for_delivery' && (
        <Pressable 
          style={styles.trackBar}
          onPress={() => router.push({ pathname: '/(customer)/track', params: { orderId: order.id } })}
        >
          <Ionicons name="navigate" size={14} color={Colors.teal} />
          <Text style={styles.trackText}>تتبع الطلب في الوقت الفعلي</Text>
        </Pressable>
      )}
    </View>
  );
}

export default function OrdersScreen() {
  const insets = useSafeAreaInsets();
  const { orders } = useApp();

  const topPad = Platform.OS === 'web' ? 67 : insets.top;

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: topPad + 10 }]}>
        <Text style={styles.title}>طلباتي</Text>
        <Text style={styles.subtitle}>{orders.length} طلب</Text>
      </View>

      <FlatList
        data={orders}
        keyExtractor={o => o.id}
        renderItem={({ item }) => <OrderCard order={item} />}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="bag-outline" size={64} color={Colors.text3} />
            <Text style={styles.emptyTitle}>لا توجد طلبات</Text>
            <Text style={styles.emptyText}>ابدأ بتصفح الخدمات وإضافة طلبك الأول</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface2 },
  header: {
    backgroundColor: '#0C4A6E', paddingHorizontal: 20, paddingBottom: 20,
  },
  title: { fontSize: 24, fontFamily: 'Cairo_700Bold', color: '#fff' },
  subtitle: { fontSize: 13, fontFamily: 'Cairo_400Regular', color: 'rgba(255,255,255,0.5)', marginTop: 2 },
  list: { padding: 20, gap: 14, paddingBottom: 100 },
  card: {
    backgroundColor: '#fff', borderRadius: 16, padding: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 3,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 },
  statusText: { fontSize: 12, fontFamily: 'Cairo_600SemiBold' },
  orderDate: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: Colors.text3 },
  storeName: { fontSize: 16, fontFamily: 'Cairo_700Bold', color: Colors.text, textAlign: 'right', marginBottom: 10 },
  itemsList: { borderTopWidth: 1, borderTopColor: Colors.border, paddingTop: 10, gap: 4, marginBottom: 12 },
  itemText: { fontSize: 13, fontFamily: 'Cairo_400Regular', color: Colors.text2, textAlign: 'right' },
  moreItems: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: Colors.text3, textAlign: 'right' },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: Colors.border, paddingTop: 12 },
  totalLabel: { fontSize: 13, fontFamily: 'Cairo_400Regular', color: Colors.text2 },
  totalAmount: { fontSize: 18, fontFamily: 'Cairo_700Bold', color: Colors.text },
  trackBar: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    marginTop: 12, backgroundColor: Colors.teal + '15', borderRadius: 10, padding: 10,
  },
  trackText: { fontSize: 13, fontFamily: 'Cairo_600SemiBold', color: Colors.teal },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 80, gap: 12 },
  emptyTitle: { fontSize: 20, fontFamily: 'Cairo_700Bold', color: Colors.text },
  emptyText: { fontSize: 14, fontFamily: 'Cairo_400Regular', color: Colors.text3, textAlign: 'center' },
});

import React from 'react';
import {
  View, Text, StyleSheet, FlatList, Pressable, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '@/constants/colors';
import { useApp, Order } from '@/context/AppContext';
import * as Haptics from 'expo-haptics';

function DeliveryCard({ order, onPickup, onDeliver }: {
  order: Order;
  onPickup: () => void;
  onDeliver: () => void;
}) {
  const isAssigned = order.status === 'preparing';
  const isPickedUp = order.status === 'out_for_delivery';

  return (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <View style={[styles.badge, { backgroundColor: isPickedUp ? '#CFFAFE' : '#EDE9FE' }]}>
          <Ionicons name={isPickedUp ? 'bicycle' : 'restaurant'} size={14} color={isPickedUp ? '#06B6D4' : '#8B5CF6'} />
          <Text style={[styles.badgeText, { color: isPickedUp ? '#06B6D4' : '#8B5CF6' }]}>
            {isPickedUp ? 'في الطريق' : 'جاهز للاستلام'}
          </Text>
        </View>
        <Text style={styles.orderNum}>#{order.id.slice(-6)}</Text>
      </View>

      <View style={styles.section}>
        <View style={styles.row}>
          <Ionicons name="storefront-outline" size={16} color={Colors.text3} />
          <Text style={styles.label}>المتجر</Text>
        </View>
        <Text style={styles.value}>{order.storeName}</Text>
      </View>

      <View style={[styles.section, styles.divider]}>
        <View style={styles.row}>
          <Ionicons name="location-outline" size={16} color={Colors.text3} />
          <Text style={styles.label}>عنوان التوصيل</Text>
        </View>
        <Text style={styles.value}>{order.address}</Text>
      </View>

      <View style={[styles.section, styles.divider]}>
        <View style={styles.row}>
          <Ionicons name="bag-outline" size={16} color={Colors.text3} />
          <Text style={styles.label}>المحتويات</Text>
        </View>
        {order.items.slice(0, 2).map((item, i) => (
          <Text key={i} style={styles.itemText}>{item.product.nameAr} × {item.quantity}</Text>
        ))}
        {order.items.length > 2 && <Text style={styles.moreText}>+{order.items.length - 2} عناصر</Text>}
      </View>

      <View style={styles.earningRow}>
        <Text style={styles.earning}>{Math.round(order.total * 0.08)} د.ع</Text>
        <Text style={styles.earningLbl}>عمولتك</Text>
      </View>

      {isAssigned && (
        <Pressable style={styles.pickupBtn} onPress={onPickup}>
          <LinearGradient colors={['#F59E0B', '#B45309']} style={styles.btnGrad}>
            <Ionicons name="bag-check" size={18} color="#fff" />
            <Text style={styles.btnText}>استلام الطلب من المتجر</Text>
          </LinearGradient>
        </Pressable>
      )}

      {isPickedUp && (
        <Pressable style={styles.deliverBtn} onPress={onDeliver}>
          <LinearGradient colors={['#22C55E', '#15803D']} style={styles.btnGrad}>
            <Ionicons name="checkmark-done-circle" size={18} color="#fff" />
            <Text style={styles.btnText}>تم التوصيل للزبون</Text>
          </LinearGradient>
        </Pressable>
      )}

      <View style={styles.mapBar}>
        <Ionicons name="map-outline" size={16} color={Colors.teal} />
        <Text style={styles.mapText}>فتح الخريطة للتوجيه</Text>
        <Ionicons name="chevron-forward" size={16} color={Colors.teal} />
      </View>
    </View>
  );
}

export default function DriverOrdersScreen() {
  const insets = useSafeAreaInsets();
  const { orders, updateOrderStatus } = useApp();
  const topPad = Platform.OS === 'web' ? 67 : insets.top;

  const myOrders = orders.filter(o => ['preparing', 'out_for_delivery'].includes(o.status));

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#B45309', '#F59E0B']} style={[styles.header, { paddingTop: topPad + 10 }]}>
        <View style={styles.headerRow}>
          <View style={styles.onlineBadge}>
            <View style={styles.onlineDot} />
            <Text style={styles.onlineText}>متصل</Text>
          </View>
          <View>
            <Text style={styles.title}>لوحة المندوب</Text>
            <Text style={styles.subtitle}>{myOrders.length} طلب نشط</Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statVal}>{orders.filter(o => o.status === 'delivered').length}</Text>
            <Text style={styles.statLbl}>تم التوصيل</Text>
          </View>
          <View style={[styles.statItem, styles.statBorder]}>
            <Text style={styles.statVal}>{orders.filter(o => o.status === 'delivered').reduce((s, o) => s + Math.round(o.total * 0.08), 0)} د.ع</Text>
            <Text style={styles.statLbl}>أرباح اليوم</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statVal}>4.9</Text>
            <Text style={styles.statLbl}>التقييم</Text>
          </View>
        </View>
      </LinearGradient>

      <FlatList
        data={myOrders}
        keyExtractor={o => o.id}
        renderItem={({ item }) => (
          <DeliveryCard
            order={item}
            onPickup={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              updateOrderStatus(item.id, 'out_for_delivery');
            }}
            onDeliver={() => {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              updateOrderStatus(item.id, 'delivered');
            }}
          />
        )}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="bicycle-outline" size={64} color={Colors.text3} />
            <Text style={styles.emptyTitle}>لا توجد طلبات حالياً</Text>
            <Text style={styles.emptyText}>ستظهر هنا الطلبات الجاهزة للتوصيل</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface2 },
  header: { paddingHorizontal: 20, paddingBottom: 20 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  title: { fontSize: 22, fontFamily: 'Cairo_700Bold', color: '#fff', textAlign: 'right' },
  subtitle: { fontSize: 13, fontFamily: 'Cairo_400Regular', color: 'rgba(255,255,255,0.7)', textAlign: 'right' },
  onlineBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6, alignSelf: 'flex-start' },
  onlineDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#22C55E' },
  onlineText: { fontSize: 13, fontFamily: 'Cairo_600SemiBold', color: '#fff' },
  statsRow: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 14, padding: 14 },
  statItem: { flex: 1, alignItems: 'center' },
  statBorder: { borderLeftWidth: 1, borderRightWidth: 1, borderColor: 'rgba(255,255,255,0.25)' },
  statVal: { fontSize: 18, fontFamily: 'Cairo_700Bold', color: '#fff' },
  statLbl: { fontSize: 11, fontFamily: 'Cairo_400Regular', color: 'rgba(255,255,255,0.6)', marginTop: 2 },
  list: { padding: 16, gap: 14, paddingBottom: 100 },
  card: {
    backgroundColor: '#fff', borderRadius: 16, padding: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.07, shadowRadius: 8, elevation: 3,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 },
  badgeText: { fontSize: 12, fontFamily: 'Cairo_600SemiBold' },
  orderNum: { fontSize: 13, fontFamily: 'Cairo_600SemiBold', color: Colors.text3 },
  section: { marginBottom: 10 },
  divider: { borderTopWidth: 1, borderTopColor: Colors.border, paddingTop: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4, justifyContent: 'flex-end' },
  label: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: Colors.text3 },
  value: { fontSize: 14, fontFamily: 'Cairo_600SemiBold', color: Colors.text, textAlign: 'right' },
  itemText: { fontSize: 13, fontFamily: 'Cairo_400Regular', color: Colors.text2, textAlign: 'right' },
  moreText: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: Colors.text3, textAlign: 'right' },
  earningRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: Colors.warning + '15', borderRadius: 10, padding: 10, marginBottom: 12 },
  earning: { fontSize: 20, fontFamily: 'Cairo_700Bold', color: Colors.warning },
  earningLbl: { fontSize: 13, fontFamily: 'Cairo_400Regular', color: Colors.text2 },
  pickupBtn: { borderRadius: 14, overflow: 'hidden', marginBottom: 10 },
  deliverBtn: { borderRadius: 14, overflow: 'hidden', marginBottom: 10 },
  btnGrad: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14 },
  btnText: { fontSize: 15, fontFamily: 'Cairo_700Bold', color: '#fff' },
  mapBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    backgroundColor: Colors.teal + '15', borderRadius: 10, padding: 10,
  },
  mapText: { fontSize: 13, fontFamily: 'Cairo_600SemiBold', color: Colors.teal, flex: 1, textAlign: 'center' },
  empty: { alignItems: 'center', paddingVertical: 80, gap: 12 },
  emptyTitle: { fontSize: 20, fontFamily: 'Cairo_700Bold', color: Colors.text },
  emptyText: { fontSize: 14, fontFamily: 'Cairo_400Regular', color: Colors.text3, textAlign: 'center' },
});

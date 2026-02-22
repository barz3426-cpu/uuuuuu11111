import React from 'react';
import {
  View, Text, StyleSheet, ScrollView, Platform, Pressable,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Colors } from '@/constants/colors';
import { useApp } from '@/context/AppContext';

function KpiCard({ icon, value, label, color, bg, sub }: {
  icon: any; value: string; label: string; color: string; bg: string; sub?: string;
}) {
  return (
    <View style={styles.kpiCard}>
      <View style={[styles.kpiIcon, { backgroundColor: bg }]}>
        <Ionicons name={icon} size={24} color={color} />
      </View>
      <Text style={styles.kpiValue}>{value}</Text>
      <Text style={styles.kpiLabel}>{label}</Text>
      {sub && <Text style={styles.kpiSub}>{sub}</Text>}
    </View>
  );
}

export default function AdminDashboard() {
  const insets = useSafeAreaInsets();
  const { orders, stores, products } = useApp();
  const topPad = Platform.OS === 'web' ? 67 : insets.top;

  const totalRevenue = orders.filter(o => o.status === 'delivered').reduce((s, o) => s + o.total, 0);
  const pendingOrders = orders.filter(o => o.status === 'pending').length;
  const deliveredOrders = orders.filter(o => o.status === 'delivered').length;

  const QUICK_ACTIONS = [
    { icon: 'add-circle-outline' as const, label: 'إضافة قسم', color: Colors.teal },
    { icon: 'megaphone-outline' as const, label: 'إشعار جماعي', color: Colors.orange },
    { icon: 'document-text-outline' as const, label: 'تقرير يومي', color: '#7C3AED' },
    { icon: 'settings-outline' as const, label: 'الإعدادات', color: Colors.text2 },
  ];

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <LinearGradient colors={['#3B0764', '#7C3AED']} style={[styles.header, { paddingTop: topPad + 10 }]}>
        <View style={styles.headerTop}>
          <View style={styles.adminBadge}>
            <Ionicons name="shield-checkmark" size={16} color="#fff" />
            <Text style={styles.adminBadgeText}>مشرف النظام</Text>
          </View>
          <Text style={styles.title}>لوحة الإدارة</Text>
        </View>
        <Text style={styles.subtitle}>مرحباً، هذه لمحة عامة عن النظام</Text>
      </LinearGradient>

      <View style={styles.kpiGrid}>
        <KpiCard icon="receipt" value={String(orders.length)} label="إجمالي الطلبات" color="#7C3AED" bg="#EDE9FE" sub={`${pendingOrders} قيد الانتظار`} />
        <KpiCard icon="cash" value={`${totalRevenue} د.ع`} label="الإيرادات" color={Colors.success} bg="#DCFCE7" sub="هذا الشهر" />
        <KpiCard icon="storefront" value={String(stores.length)} label="المتاجر" color={Colors.orange} bg={Colors.orange + '20'} sub={`${stores.filter(s => s.isOpen).length} مفتوح`} />
        <KpiCard icon="cube" value={String(products.length)} label="المنتجات" color={Colors.teal} bg={Colors.teal + '20'} />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>إجراءات سريعة</Text>
        <View style={styles.actionsGrid}>
          {QUICK_ACTIONS.map((a, i) => (
            <Pressable key={i} style={({ pressed }) => [styles.actionCard, { opacity: pressed ? 0.8 : 1 }]}>
              <View style={[styles.actionIcon, { backgroundColor: a.color + '18' }]}>
                <Ionicons name={a.icon} size={22} color={a.color} />
              </View>
              <Text style={styles.actionLabel}>{a.label}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>آخر الطلبات</Text>
        <View style={styles.ordersCard}>
          {orders.length === 0 ? (
            <View style={styles.emptySmall}>
              <Ionicons name="receipt-outline" size={32} color={Colors.text3} />
              <Text style={styles.emptySmallText}>لا توجد طلبات</Text>
            </View>
          ) : (
            orders.slice(0, 5).map((order, i) => (
              <View key={order.id} style={[styles.orderRow, i < orders.slice(0, 5).length - 1 && styles.orderBorder]}>
                <View style={styles.orderLeft}>
                  <Text style={styles.orderId}>#{order.id.slice(-6)}</Text>
                  <Text style={styles.orderStore}>{order.storeName}</Text>
                </View>
                <View style={styles.orderRight}>
                  <Text style={styles.orderTotal}>{order.total} د.ع</Text>
                  <View style={[styles.miniStatus, {
                    backgroundColor:
                      order.status === 'delivered' ? '#DCFCE7' :
                        order.status === 'pending' ? '#FEF3C7' :
                          order.status === 'rejected' ? '#FEE2E2' : '#DBEAFE'
                  }]}>
                    <Text style={[styles.miniStatusText, {
                      color:
                        order.status === 'delivered' ? Colors.success :
                          order.status === 'pending' ? Colors.warning :
                            order.status === 'rejected' ? Colors.error : '#3B82F6'
                    }]}>
                      {order.status === 'delivered' ? 'تم' : order.status === 'pending' ? 'انتظار' : order.status === 'rejected' ? 'مرفوض' : 'نشط'}
                    </Text>
                  </View>
                </View>
              </View>
            ))
          )}
        </View>
      </View>

      <Pressable
        style={styles.switchBtn}
        onPress={() => { router.replace('/'); }}
      >
        <Ionicons name="swap-horizontal-outline" size={20} color="#7C3AED" />
        <Text style={styles.switchText}>تغيير الدور</Text>
      </Pressable>
      <View style={{ height: 100 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface2 },
  header: { paddingHorizontal: 20, paddingBottom: 24 },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  title: { fontSize: 22, fontFamily: 'Cairo_700Bold', color: '#fff' },
  subtitle: { fontSize: 13, fontFamily: 'Cairo_400Regular', color: 'rgba(255,255,255,0.6)' },
  adminBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 5 },
  adminBadgeText: { fontSize: 12, fontFamily: 'Cairo_600SemiBold', color: '#fff' },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, padding: 16 },
  kpiCard: {
    width: '47%', backgroundColor: '#fff', borderRadius: 16, padding: 14, gap: 4,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 6, elevation: 3,
  },
  kpiIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  kpiValue: { fontSize: 20, fontFamily: 'Cairo_700Bold', color: Colors.text },
  kpiLabel: { fontSize: 12, fontFamily: 'Cairo_600SemiBold', color: Colors.text2 },
  kpiSub: { fontSize: 11, fontFamily: 'Cairo_400Regular', color: Colors.text3 },
  section: { paddingHorizontal: 16, marginBottom: 16 },
  sectionTitle: { fontSize: 17, fontFamily: 'Cairo_700Bold', color: Colors.text, marginBottom: 12, textAlign: 'right' },
  actionsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  actionCard: { width: '47%', backgroundColor: '#fff', borderRadius: 14, padding: 14, alignItems: 'center', gap: 8 },
  actionIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  actionLabel: { fontSize: 13, fontFamily: 'Cairo_600SemiBold', color: Colors.text, textAlign: 'center' },
  ordersCard: { backgroundColor: '#fff', borderRadius: 16, overflow: 'hidden' },
  orderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 12 },
  orderBorder: { borderBottomWidth: 1, borderBottomColor: Colors.border },
  orderLeft: {},
  orderId: { fontSize: 13, fontFamily: 'Cairo_600SemiBold', color: Colors.text, textAlign: 'right' },
  orderStore: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: Colors.text3, textAlign: 'right' },
  orderRight: { alignItems: 'flex-end', gap: 4 },
  orderTotal: { fontSize: 14, fontFamily: 'Cairo_700Bold', color: Colors.text },
  miniStatus: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  miniStatusText: { fontSize: 11, fontFamily: 'Cairo_600SemiBold' },
  emptySmall: { alignItems: 'center', paddingVertical: 24, gap: 8 },
  emptySmallText: { fontSize: 13, fontFamily: 'Cairo_400Regular', color: Colors.text3 },
  switchBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    marginHorizontal: 16, marginTop: 8, backgroundColor: '#7C3AED20',
    borderRadius: 14, paddingVertical: 14,
  },
  switchText: { fontSize: 15, fontFamily: 'Cairo_700Bold', color: '#7C3AED' },
});

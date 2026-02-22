import React from 'react';
import {
  View, Text, StyleSheet, FlatList, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/colors';
import { useApp, Order } from '@/context/AppContext';

function HistoryCard({ order }: { order: Order }) {
  const date = new Date(order.createdAt);
  const dateStr = date.toLocaleDateString('ar-SA', { month: 'long', day: 'numeric' });
  const earning = Math.round(order.total * 0.08);

  return (
    <View style={styles.card}>
      <View style={styles.cardLeft}>
        <View style={[styles.iconWrap, { backgroundColor: order.status === 'delivered' ? '#DCFCE7' : '#FEE2E2' }]}>
          <Ionicons
            name={order.status === 'delivered' ? 'checkmark-circle' : 'close-circle'}
            size={24}
            color={order.status === 'delivered' ? Colors.success : Colors.error}
          />
        </View>
        <View>
          <Text style={styles.storeName}>{order.storeName}</Text>
          <Text style={styles.date}>{dateStr}</Text>
          <Text style={styles.itemCount}>{order.items.length} عنصر</Text>
        </View>
      </View>
      <View style={styles.cardRight}>
        <Text style={styles.earning}>{earning} د.ع</Text>
        <Text style={styles.earningLbl}>العمولة</Text>
      </View>
    </View>
  );
}

export default function DriverHistoryScreen() {
  const insets = useSafeAreaInsets();
  const { orders } = useApp();
  const topPad = Platform.OS === 'web' ? 67 : insets.top;

  const history = orders.filter(o => ['delivered', 'rejected'].includes(o.status));
  const totalEarned = history.filter(o => o.status === 'delivered').reduce((s, o) => s + Math.round(o.total * 0.08), 0);

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: topPad + 10 }]}>
        <Text style={styles.title}>سجل التوصيل</Text>
        <View style={styles.summaryRow}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryVal}>{history.filter(o => o.status === 'delivered').length}</Text>
            <Text style={styles.summaryLbl}>توصيلة</Text>
          </View>
          <View style={[styles.summaryItem, styles.summaryBorder]}>
            <Text style={styles.summaryVal}>{totalEarned} د.ع</Text>
            <Text style={styles.summaryLbl}>إجمالي الأرباح</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryVal}>4.9</Text>
            <Text style={styles.summaryLbl}>التقييم</Text>
          </View>
        </View>
      </View>

      <FlatList
        data={history}
        keyExtractor={o => o.id}
        renderItem={({ item }) => <HistoryCard order={item} />}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="time-outline" size={56} color={Colors.text3} />
            <Text style={styles.emptyText}>لا يوجد سجل توصيل بعد</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface2 },
  header: { backgroundColor: '#0C4A6E', paddingHorizontal: 20, paddingBottom: 20 },
  title: { fontSize: 22, fontFamily: 'Cairo_700Bold', color: '#fff', marginBottom: 14 },
  summaryRow: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 14, padding: 14 },
  summaryItem: { flex: 1, alignItems: 'center' },
  summaryBorder: { borderLeftWidth: 1, borderRightWidth: 1, borderColor: 'rgba(255,255,255,0.15)' },
  summaryVal: { fontSize: 18, fontFamily: 'Cairo_700Bold', color: '#fff' },
  summaryLbl: { fontSize: 11, fontFamily: 'Cairo_400Regular', color: 'rgba(255,255,255,0.5)', marginTop: 2 },
  list: { padding: 16, gap: 10, paddingBottom: 100 },
  card: {
    backgroundColor: '#fff', borderRadius: 14, padding: 14,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
  },
  cardLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconWrap: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  storeName: { fontSize: 14, fontFamily: 'Cairo_600SemiBold', color: Colors.text },
  date: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: Colors.text3, marginTop: 2 },
  itemCount: { fontSize: 11, fontFamily: 'Cairo_400Regular', color: Colors.text3 },
  cardRight: { alignItems: 'flex-end' },
  earning: { fontSize: 18, fontFamily: 'Cairo_700Bold', color: Colors.success },
  earningLbl: { fontSize: 11, fontFamily: 'Cairo_400Regular', color: Colors.text3 },
  empty: { alignItems: 'center', paddingVertical: 80, gap: 12 },
  emptyText: { fontSize: 15, fontFamily: 'Cairo_400Regular', color: Colors.text3 },
});

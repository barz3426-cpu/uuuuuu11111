import React from 'react';
import {
  View, Text, StyleSheet, ScrollView, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '@/constants/colors';
import { useApp } from '@/context/AppContext';

function StatCard({ icon, value, label, color, bg }: {
  icon: any; value: string; label: string; color: string; bg: string;
}) {
  return (
    <View style={[styles.statCard, { backgroundColor: '#fff' }]}>
      <View style={[styles.statIcon, { backgroundColor: bg }]}>
        <Ionicons name={icon} size={22} color={color} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

export default function StatsScreen() {
  const insets = useSafeAreaInsets();
  const { orders } = useApp();
  const topPad = Platform.OS === 'web' ? 67 : insets.top;

  const delivered = orders.filter(o => o.status === 'delivered').length;
  const revenue = orders.filter(o => o.status === 'delivered').reduce((s, o) => s + o.total, 0);
  const pending = orders.filter(o => o.status === 'pending').length;
  const rejected = orders.filter(o => o.status === 'rejected').length;

  const BARS = [
    { day: 'الأحد', val: 0.3 },
    { day: 'الاثنين', val: 0.6 },
    { day: 'الثلاثاء', val: 0.45 },
    { day: 'الأربعاء', val: 0.8 },
    { day: 'الخميس', val: 0.7 },
    { day: 'الجمعة', val: 0.95 },
    { day: 'السبت', val: 0.5 },
  ];

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <LinearGradient colors={['#CC4A1A', '#FF6B35']} style={[styles.header, { paddingTop: topPad + 10 }]}>
        <Text style={styles.title}>الإحصاءات</Text>
        <Text style={styles.subtitle}>هذا الأسبوع</Text>
      </LinearGradient>

      <View style={styles.statsGrid}>
        <StatCard icon="checkmark-circle" value={String(delivered)} label="تم التوصيل" color={Colors.success} bg="#DCFCE7" />
        <StatCard icon="cash" value={`${revenue} ر.س`} label="الإيرادات" color={Colors.teal} bg={Colors.teal + '20'} />
        <StatCard icon="time" value={String(pending)} label="قيد الانتظار" color={Colors.warning} bg="#FEF3C7" />
        <StatCard icon="close-circle" value={String(rejected)} label="مرفوضة" color={Colors.error} bg="#FEE2E2" />
      </View>

      <View style={styles.chartSection}>
        <Text style={styles.chartTitle}>الطلبات اليومية</Text>
        <View style={styles.chart}>
          {BARS.map((b, i) => (
            <View key={i} style={styles.barGroup}>
              <View style={styles.barBg}>
                <View style={[styles.bar, { height: `${b.val * 100}%`, backgroundColor: Colors.orange }]} />
              </View>
              <Text style={styles.barDay}>{b.day.slice(0, 3)}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.ratingsSection}>
        <Text style={styles.chartTitle}>التقييمات</Text>
        <View style={styles.ratingCard}>
          <Text style={styles.bigRating}>4.8</Text>
          <View style={styles.stars}>
            {[1, 2, 3, 4, 5].map(s => (
              <Ionicons key={s} name="star" size={20} color={s <= 5 ? Colors.warning : Colors.border} />
            ))}
          </View>
          <Text style={styles.ratingCount}>من 128 تقييم</Text>

          {[
            { stars: 5, pct: 0.72 },
            { stars: 4, pct: 0.18 },
            { stars: 3, pct: 0.06 },
            { stars: 2, pct: 0.03 },
            { stars: 1, pct: 0.01 },
          ].map(r => (
            <View key={r.stars} style={styles.ratingRow}>
              <View style={styles.ratingBarBg}>
                <View style={[styles.ratingBar, { width: `${r.pct * 100}%` }]} />
              </View>
              <View style={styles.ratingStarRow}>
                <Text style={styles.ratingStarNum}>{r.stars}</Text>
                <Ionicons name="star" size={12} color={Colors.warning} />
              </View>
            </View>
          ))}
        </View>
      </View>
      <View style={{ height: 100 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface2 },
  header: { paddingHorizontal: 20, paddingBottom: 24 },
  title: { fontSize: 24, fontFamily: 'Cairo_700Bold', color: '#fff' },
  subtitle: { fontSize: 13, fontFamily: 'Cairo_400Regular', color: 'rgba(255,255,255,0.6)' },
  statsGrid: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 12, padding: 16,
  },
  statCard: {
    width: '47%', borderRadius: 16, padding: 16, alignItems: 'center', gap: 8,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 6, elevation: 3,
  },
  statIcon: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  statValue: { fontSize: 22, fontFamily: 'Cairo_700Bold', color: Colors.text },
  statLabel: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: Colors.text3 },
  chartSection: { marginHorizontal: 16, backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 16 },
  chartTitle: { fontSize: 16, fontFamily: 'Cairo_700Bold', color: Colors.text, textAlign: 'right', marginBottom: 16 },
  chart: { flexDirection: 'row', gap: 8, height: 120, alignItems: 'flex-end' },
  barGroup: { flex: 1, alignItems: 'center', gap: 6 },
  barBg: { flex: 1, width: '100%', backgroundColor: Colors.surface2, borderRadius: 6, justifyContent: 'flex-end', overflow: 'hidden' },
  bar: { borderRadius: 6, width: '100%' },
  barDay: { fontSize: 10, fontFamily: 'Cairo_400Regular', color: Colors.text3 },
  ratingsSection: { marginHorizontal: 16, marginBottom: 16 },
  ratingCard: { backgroundColor: '#fff', borderRadius: 16, padding: 16, alignItems: 'center' },
  bigRating: { fontSize: 48, fontFamily: 'Cairo_700Bold', color: Colors.text },
  stars: { flexDirection: 'row', gap: 4, marginBottom: 6 },
  ratingCount: { fontSize: 13, fontFamily: 'Cairo_400Regular', color: Colors.text3, marginBottom: 16 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, width: '100%', marginBottom: 8 },
  ratingStarRow: { flexDirection: 'row', alignItems: 'center', gap: 2, width: 28, justifyContent: 'flex-end' },
  ratingStarNum: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: Colors.text2 },
  ratingBarBg: { flex: 1, height: 8, backgroundColor: Colors.surface2, borderRadius: 4, overflow: 'hidden' },
  ratingBar: { height: '100%', backgroundColor: Colors.warning, borderRadius: 4 },
});

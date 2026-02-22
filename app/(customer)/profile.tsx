import React from 'react';
import {
  View, Text, StyleSheet, ScrollView, Pressable, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Colors } from '@/constants/colors';
import { useApp } from '@/context/AppContext';

const MENU_ITEMS = [
  { icon: 'location-outline' as const, label: 'عناويني المحفوظة', sub: 'إدارة عناوين التوصيل' },
  { icon: 'wallet-outline' as const, label: 'المحفظة الرقمية', sub: 'رصيدك: 0 ر.س' },
  { icon: 'star-outline' as const, label: 'تقييماتي', sub: 'تقييمات المتاجر والمناديب' },
  { icon: 'notifications-outline' as const, label: 'الإشعارات', sub: 'إعدادات التنبيهات' },
  { icon: 'help-circle-outline' as const, label: 'المساعدة والدعم', sub: 'تواصل معنا' },
  { icon: 'information-circle-outline' as const, label: 'عن التطبيق', sub: 'الإصدار 1.0.0' },
];

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { setRole, orders } = useApp();
  const topPad = Platform.OS === 'web' ? 67 : insets.top;

  const completedOrders = orders.filter(o => o.status === 'delivered').length;

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <LinearGradient colors={['#0B1929', '#102240']} style={[styles.headerGrad, { paddingTop: topPad + 10 }]}>
        <View style={styles.avatarWrap}>
          <LinearGradient colors={['#00B4A6', '#007A70']} style={styles.avatar}>
            <Ionicons name="person" size={36} color="#fff" />
          </LinearGradient>
        </View>
        <Text style={styles.userName}>زبون خدماتي</Text>
        <Text style={styles.userPhone}>+966 5X XXX XXXX</Text>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{orders.length}</Text>
            <Text style={styles.statLbl}>إجمالي الطلبات</Text>
          </View>
          <View style={[styles.statBox, styles.statBorder]}>
            <Text style={styles.statNum}>{completedOrders}</Text>
            <Text style={styles.statLbl}>تم التوصيل</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>4.8</Text>
            <Text style={styles.statLbl}>تقييمك</Text>
          </View>
        </View>
      </LinearGradient>

      <View style={styles.menuSection}>
        {MENU_ITEMS.map((item, i) => (
          <Pressable
            key={i}
            style={({ pressed }) => [styles.menuItem, { opacity: pressed ? 0.7 : 1 }, i < MENU_ITEMS.length - 1 && styles.menuBorder]}
          >
            <View style={styles.menuLeft}>
              <Ionicons name="chevron-forward" size={18} color={Colors.text3} />
            </View>
            <View style={styles.menuRight}>
              <Text style={styles.menuLabel}>{item.label}</Text>
              <Text style={styles.menuSub}>{item.sub}</Text>
            </View>
            <View style={[styles.menuIcon, { backgroundColor: Colors.teal + '15' }]}>
              <Ionicons name={item.icon} size={20} color={Colors.teal} />
            </View>
          </Pressable>
        ))}
      </View>

      <Pressable
        style={styles.switchBtn}
        onPress={() => {
          setRole(null);
          router.replace('/');
        }}
      >
        <Ionicons name="swap-horizontal-outline" size={20} color={Colors.orange} />
        <Text style={styles.switchText}>تغيير الدور</Text>
      </Pressable>

      <Pressable style={styles.logoutBtn} onPress={() => { setRole(null); router.replace('/'); }}>
        <Ionicons name="log-out-outline" size={20} color={Colors.error} />
        <Text style={styles.logoutText}>تسجيل الخروج</Text>
      </Pressable>

      <View style={{ height: 100 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface2 },
  headerGrad: { paddingHorizontal: 20, paddingBottom: 30, alignItems: 'center' },
  avatarWrap: { marginBottom: 14 },
  avatar: {
    width: 80, height: 80, borderRadius: 24,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: Colors.teal, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.4, shadowRadius: 14, elevation: 8,
  },
  userName: { fontSize: 22, fontFamily: 'Cairo_700Bold', color: '#fff' },
  userPhone: { fontSize: 14, fontFamily: 'Cairo_400Regular', color: 'rgba(255,255,255,0.5)', marginTop: 4, marginBottom: 20 },
  statsRow: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 16, padding: 16, width: '100%' },
  statBox: { flex: 1, alignItems: 'center' },
  statBorder: { borderLeftWidth: 1, borderRightWidth: 1, borderColor: 'rgba(255,255,255,0.15)' },
  statNum: { fontSize: 22, fontFamily: 'Cairo_700Bold', color: '#fff' },
  statLbl: { fontSize: 11, fontFamily: 'Cairo_400Regular', color: 'rgba(255,255,255,0.5)', marginTop: 2 },
  menuSection: { backgroundColor: '#fff', marginHorizontal: 20, marginTop: 20, borderRadius: 16, overflow: 'hidden' },
  menuItem: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 16, gap: 12 },
  menuBorder: { borderBottomWidth: 1, borderBottomColor: Colors.border },
  menuLeft: {},
  menuRight: { flex: 1 },
  menuLabel: { fontSize: 15, fontFamily: 'Cairo_600SemiBold', color: Colors.text, textAlign: 'right' },
  menuSub: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: Colors.text3, marginTop: 2, textAlign: 'right' },
  menuIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  switchBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    marginHorizontal: 20, marginTop: 16, backgroundColor: Colors.orange + '15',
    borderRadius: 14, paddingVertical: 14,
  },
  switchText: { fontSize: 15, fontFamily: 'Cairo_700Bold', color: Colors.orange },
  logoutBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    marginHorizontal: 20, marginTop: 10, backgroundColor: Colors.error + '12',
    borderRadius: 14, paddingVertical: 14,
  },
  logoutText: { fontSize: 15, fontFamily: 'Cairo_700Bold', color: Colors.error },
});

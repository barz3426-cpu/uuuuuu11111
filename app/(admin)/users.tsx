import React, { useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, Pressable, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/colors';

const MOCK_USERS = [
  { id: 'u1', name: 'أحمد محمد', role: 'customer', phone: '+966 50 111 2233', status: 'active', orders: 12 },
  { id: 'u2', name: 'سارة عبدالله', role: 'customer', phone: '+966 55 222 3344', status: 'active', orders: 5 },
  { id: 'u3', name: 'خالد الزهراني', role: 'store', phone: '+966 54 333 4455', status: 'active', orders: 87 },
  { id: 'u4', name: 'فاطمة العمري', role: 'driver', phone: '+966 56 444 5566', status: 'active', orders: 143 },
  { id: 'u5', name: 'محمد السهلي', role: 'customer', phone: '+966 59 555 6677', status: 'suspended', orders: 2 },
  { id: 'u6', name: 'نورة القحطاني', role: 'driver', phone: '+966 53 666 7788', status: 'active', orders: 98 },
  { id: 'u7', name: 'عمر الشمري', role: 'store', phone: '+966 58 777 8899', status: 'active', orders: 34 },
];

const ROLE_CONFIG: Record<string, { label: string; color: string; bg: string; icon: string }> = {
  customer: { label: 'زبون', color: Colors.teal, bg: Colors.teal + '18', icon: 'person' },
  store: { label: 'متجر', color: Colors.orange, bg: Colors.orange + '18', icon: 'storefront' },
  driver: { label: 'مندوب', color: Colors.warning, bg: Colors.warning + '18', icon: 'bicycle' },
  admin: { label: 'مشرف', color: '#7C3AED', bg: '#7C3AED18', icon: 'shield-checkmark' },
};

function UserCard({ user }: { user: typeof MOCK_USERS[0] }) {
  const cfg = ROLE_CONFIG[user.role];
  return (
    <View style={styles.userCard}>
      <View style={[styles.userAvatar, { backgroundColor: cfg.bg }]}>
        <Ionicons name={cfg.icon as any} size={20} color={cfg.color} />
      </View>
      <View style={styles.userInfo}>
        <View style={styles.userNameRow}>
          <View style={[styles.statusDot, { backgroundColor: user.status === 'active' ? Colors.success : Colors.error }]} />
          <Text style={styles.userName}>{user.name}</Text>
        </View>
        <Text style={styles.userPhone}>{user.phone}</Text>
        <Text style={styles.userOrders}>{user.orders} طلب</Text>
      </View>
      <View style={styles.userRight}>
        <View style={[styles.roleBadge, { backgroundColor: cfg.bg }]}>
          <Text style={[styles.roleText, { color: cfg.color }]}>{cfg.label}</Text>
        </View>
        <Pressable style={[styles.actionBtn, { backgroundColor: user.status === 'active' ? Colors.error + '15' : Colors.success + '15' }]}>
          <Ionicons name={user.status === 'active' ? 'ban' : 'checkmark-circle'} size={16} color={user.status === 'active' ? Colors.error : Colors.success} />
        </Pressable>
      </View>
    </View>
  );
}

const TABS = [
  { id: 'all', label: 'الكل' },
  { id: 'customer', label: 'الزبائن' },
  { id: 'store', label: 'المتاجر' },
  { id: 'driver', label: 'المناديب' },
];

export default function UsersScreen() {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState('all');
  const topPad = Platform.OS === 'web' ? 67 : insets.top;

  const filtered = tab === 'all' ? MOCK_USERS : MOCK_USERS.filter(u => u.role === tab);

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: topPad + 10 }]}>
        <Text style={styles.title}>إدارة المستخدمين</Text>
        <Text style={styles.subtitle}>{MOCK_USERS.length} مستخدم مسجل</Text>
        <View style={styles.tabRow}>
          {TABS.map(t => (
            <Pressable key={t.id} style={[styles.tab, tab === t.id && styles.activeTab]} onPress={() => setTab(t.id)}>
              <Text style={[styles.tabText, tab === t.id && styles.activeTabText]}>{t.label}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={u => u.id}
        renderItem={({ item }) => <UserCard user={item} />}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface2 },
  header: { backgroundColor: '#0B1929', paddingHorizontal: 20, paddingBottom: 16 },
  title: { fontSize: 22, fontFamily: 'Cairo_700Bold', color: '#fff' },
  subtitle: { fontSize: 13, fontFamily: 'Cairo_400Regular', color: 'rgba(255,255,255,0.5)', marginBottom: 14 },
  tabRow: { flexDirection: 'row', gap: 8 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 7, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.1)' },
  activeTab: { backgroundColor: '#7C3AED' },
  tabText: { fontSize: 12, fontFamily: 'Cairo_600SemiBold', color: 'rgba(255,255,255,0.6)' },
  activeTabText: { color: '#fff' },
  list: { padding: 16, gap: 10, paddingBottom: 100 },
  userCard: {
    backgroundColor: '#fff', borderRadius: 14, padding: 14,
    flexDirection: 'row', alignItems: 'center', gap: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
  },
  userAvatar: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  userInfo: { flex: 1 },
  userNameRow: { flexDirection: 'row', alignItems: 'center', gap: 6, justifyContent: 'flex-end' },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  userName: { fontSize: 14, fontFamily: 'Cairo_600SemiBold', color: Colors.text },
  userPhone: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: Colors.text3, textAlign: 'right', marginTop: 2 },
  userOrders: { fontSize: 11, fontFamily: 'Cairo_400Regular', color: Colors.text3, textAlign: 'right' },
  userRight: { gap: 8, alignItems: 'flex-end' },
  roleBadge: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  roleText: { fontSize: 11, fontFamily: 'Cairo_700Bold' },
  actionBtn: { width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
});

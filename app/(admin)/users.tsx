import React, { useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, Pressable, Platform, Alert, Modal, TextInput, ScrollView
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/query-client';
import { Colors } from '@/constants/colors';
import { User } from '@/context/AuthContext';

type UserRole = 'customer' | 'store' | 'driver' | 'admin';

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

const getRoleLabel = (role: string) => {
  switch (role) {
    case 'admin': return 'مشرف';
    case 'store': return 'متجر';
    case 'driver': return 'مندوب';
    default: return 'زبون';
  }
};

const getRoleColor = (role: string) => {
  switch (role) {
    case 'admin': return '#7C3AED';
    case 'store': return Colors.orange;
    case 'driver': return Colors.teal;
    default: return '#3B82F6';
  }
};

export default function AdminUsers() {
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const [filter, setFilter] = useState<UserRole | 'all'>('all');
  const [showAddDriver, setShowAddDriver] = useState(false);
  
  const [newDriver, setNewDriver] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
  });

  const { data: users = [], isLoading } = useQuery<User[]>({
    queryKey: ['/api/users'],
  });

  const blockMutation = useMutation({
    mutationFn: async ({ id, block }: { id: string; block: boolean }) => {
      const endpoint = block ? `/api/users/${id}/block` : `/api/users/${id}/unblock`;
      await apiRequest('PUT', endpoint);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['/api/users'] }),
  });

  const addDriverMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest('POST', '/api/auth/register', { ...data, role: 'driver' });
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['/api/users'] });
      setShowAddDriver(false);
      setNewDriver({ name: '', email: '', phone: '', password: '' });
      Alert.alert('نجاح', 'تم إضافة المندوب بنجاح');
    },
    onError: (err: any) => {
      Alert.alert('خطأ', err.message || 'فشل إضافة المندوب');
    }
  });

  const filteredUsers = users.filter(u => filter === 'all' ? true : u.role === filter);

  const handleBlockToggle = (user: User) => {
    const isBlocked = user.status === 'blocked';
    Alert.alert(
      isBlocked ? 'إلغاء الحظر' : 'حظر المستخدم',
      `هل أنت متأكد من ${isBlocked ? 'إلغاء حظر' : 'حظر'} ${user.name}؟`,
      [
        { text: 'إلغاء', style: 'cancel' },
        { 
          text: 'تأكيد', 
          style: isBlocked ? 'default' : 'destructive',
          onPress: () => blockMutation.mutate({ id: user.id, block: !isBlocked }) 
        },
      ]
    );
  };

  const renderUser = ({ item }: { item: User }) => (
    <View style={styles.userCard}>
      <View style={styles.userHeader}>
        <View style={styles.avatarPlaceholder}>
          <Ionicons name="person" size={24} color={Colors.text3} />
        </View>
        <View style={styles.userInfo}>
          <Text style={styles.userName}>{item.name}</Text>
          <Text style={styles.userEmail}>{item.email}</Text>
        </View>
        <View style={[styles.roleBadge, { backgroundColor: getRoleColor(item.role) + '20' }]}>
          <Text style={[styles.roleText, { color: getRoleColor(item.role) }]}>{getRoleLabel(item.role)}</Text>
        </View>
      </View>
      
      <View style={styles.userActions}>
        <View style={styles.statusInfo}>
          <View style={[styles.statusDot, { backgroundColor: item.status === 'blocked' ? Colors.error : Colors.success }]} />
          <Text style={styles.statusText}>{item.status === 'blocked' ? 'محظور' : 'نشط'}</Text>
        </View>
        
        <Pressable 
          style={[styles.blockBtn, item.status === 'blocked' && styles.unblockBtn]}
          onPress={() => handleBlockToggle(item)}
        >
          <Ionicons 
            name={item.status === 'blocked' ? 'lock-open-outline' : 'lock-closed-outline'} 
            size={18} 
            color={item.status === 'blocked' ? Colors.success : Colors.error} 
          />
          <Text style={[styles.blockBtnText, { color: item.status === 'blocked' ? Colors.success : Colors.error }]}>
            {item.status === 'blocked' ? 'إلغاء الحظر' : 'حظر'}
          </Text>
        </Pressable>
      </View>
    </View>
  );

  return (
    <View style={[styles.container, { paddingTop: Platform.OS === 'web' ? 67 : insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.title}>إدارة المستخدمين</Text>
        <Pressable style={styles.addBtn} onPress={() => setShowAddDriver(true)}>
          <Ionicons name="add" size={24} color="#fff" />
          <Text style={styles.addBtnText}>إضافة مندوب</Text>
        </Pressable>
      </View>

      <View style={styles.filterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          <FilterChip label="الكل" active={filter === 'all'} onPress={() => setFilter('all')} />
          <FilterChip label="زبائن" active={filter === 'customer'} onPress={() => setFilter('customer')} />
          <FilterChip label="متاجر" active={filter === 'store'} onPress={() => setFilter('store')} />
          <FilterChip label="مناديب" active={filter === 'driver'} onPress={() => setFilter('driver')} />
        </ScrollView>
      </View>

      <FlatList
        data={filteredUsers}
        renderItem={renderUser}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="people-outline" size={64} color={Colors.text3} />
            <Text style={styles.emptyText}>لا يوجد مستخدمون</Text>
          </View>
        }
      />

      <Modal visible={showAddDriver} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>إضافة مندوب جديد</Text>
              <Pressable onPress={() => setShowAddDriver(false)}>
                <Ionicons name="close" size={24} color={Colors.text} />
              </Pressable>
            </View>
            
            <ScrollView style={styles.modalForm}>
              <Text style={styles.label}>الاسم</Text>
              <TextInput 
                style={styles.input} 
                value={newDriver.name} 
                onChangeText={t => setNewDriver(p => ({...p, name: t}))}
                placeholder="اسم المندوب"
                textAlign="right"
              />
              
              <Text style={styles.label}>البريد الإلكتروني</Text>
              <TextInput 
                style={styles.input} 
                value={newDriver.email} 
                onChangeText={t => setNewDriver(p => ({...p, email: t}))}
                placeholder="email@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                textAlign="right"
              />

              <Text style={styles.label}>رقم الجوال</Text>
              <TextInput 
                style={styles.input} 
                value={newDriver.phone} 
                onChangeText={t => setNewDriver(p => ({...p, phone: t}))}
                placeholder="05xxxxxxxx"
                keyboardType="phone-pad"
                textAlign="right"
              />

              <Text style={styles.label}>كلمة المرور</Text>
              <TextInput 
                style={styles.input} 
                value={newDriver.password} 
                onChangeText={t => setNewDriver(p => ({...p, password: t}))}
                placeholder="********"
                secureTextEntry
                textAlign="right"
              />

              <Pressable 
                style={[styles.submitBtn, addDriverMutation.isPending && styles.disabledBtn]}
                onPress={() => addDriverMutation.mutate(newDriver)}
                disabled={addDriverMutation.isPending}
              >
                <Text style={styles.submitBtnText}>حفظ</Text>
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
  filterContainer: { backgroundColor: '#fff', paddingVertical: 12 },
  filterScroll: { paddingHorizontal: 16, flexDirection: 'row-reverse', gap: 8 },
  chip: { paddingHorizontal: 16, paddingVertical: 6, borderRadius: 20, backgroundColor: Colors.surface3 },
  activeChip: { backgroundColor: Colors.teal },
  chipText: { fontSize: 13, fontFamily: 'Cairo_600SemiBold', color: Colors.text2 },
  activeChipText: { color: '#fff' },
  list: { padding: 16, gap: 12 },
  userCard: { 
    backgroundColor: '#fff', 
    borderRadius: 16, 
    padding: 16, 
    gap: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
  },
  userHeader: { flexDirection: 'row-reverse', alignItems: 'center', gap: 12 },
  avatarPlaceholder: { width: 48, height: 48, borderRadius: 24, backgroundColor: Colors.surface3, alignItems: 'center', justifyContent: 'center' },
  userInfo: { flex: 1, alignItems: 'flex-end' },
  userName: { fontSize: 16, fontFamily: 'Cairo_700Bold', color: Colors.text },
  userEmail: { fontSize: 13, fontFamily: 'Cairo_400Regular', color: Colors.text3 },
  roleBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  roleText: { fontSize: 11, fontFamily: 'Cairo_700Bold' },
  userActions: { 
    flexDirection: 'row-reverse', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    paddingTop: 12, 
    borderTopWidth: 1, 
    borderTopColor: Colors.border 
  },
  statusInfo: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontSize: 13, fontFamily: 'Cairo_600SemiBold', color: Colors.text2 },
  blockBtn: { flexDirection: 'row-reverse', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  unblockBtn: { backgroundColor: Colors.success + '10' },
  blockBtnText: { fontSize: 13, fontFamily: 'Cairo_700Bold' },
  empty: { alignItems: 'center', justifyContent: 'center', paddingVertical: 60, gap: 12 },
  emptyText: { fontSize: 16, fontFamily: 'Cairo_600SemiBold', color: Colors.text3 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingBottom: 40, maxHeight: '90%' },
  modalHeader: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: Colors.border },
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
  disabledBtn: { opacity: 0.6 }
});

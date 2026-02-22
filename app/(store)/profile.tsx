import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, Platform, Alert, Switch } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '@/constants/colors';
import { useAuth } from '@/context/AuthContext';
import { useApp } from '@/context/AppContext';
import { LinearGradient } from 'expo-linear-gradient';
import { apiRequest } from '@/lib/query-client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';

export default function StoreProfileScreen() {
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const { currentUser, logout, updateProfile } = useAuth();
  const { stores, pickedLocation, setPickedLocation } = useApp();

  const store = stores.find(s => s.ownerId === currentUser?.id);

  const [name, setName] = useState(currentUser?.name || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');

  const [storeName, setStoreName] = useState(store?.nameAr || '');
  const [storeAddress, setStoreAddress] = useState(store?.address || '');
  const [storeLat, setStoreLat] = useState<number | null>(store?.lat ?? null);
  const [storeLng, setStoreLng] = useState<number | null>(store?.lng ?? null);
  const [deliveryFee, setDeliveryFee] = useState(store?.deliveryFee.toString() || '0');
  const [deliveryTime, setDeliveryTime] = useState(store?.deliveryTime || '');
  const [isOpen, setIsOpen] = useState(store?.isOpen ?? true);

  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    if (pickedLocation) {
      setStoreAddress(pickedLocation.address);
      setStoreLat(pickedLocation.lat);
      setStoreLng(pickedLocation.lng);
      setPickedLocation(null);
      if (!isEditing) setIsEditing(true);
    }
  }, [pickedLocation]);

  const updateStoreMutation = useMutation({
    mutationFn: async (data: any) => {
      if (!store?.id) return;
      const res = await apiRequest('PUT', `/api/stores/${store.id}`, data);
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['/api/stores'] });
    }
  });

  const handleSave = async () => {
    try {
      await updateProfile({ name, phone });
      if (store) {
        await updateStoreMutation.mutateAsync({
          name_ar: storeName,
          address: storeAddress,
          lat: storeLat,
          lng: storeLng,
          delivery_fee: parseFloat(deliveryFee),
          delivery_time: deliveryTime,
          is_open: isOpen,
        });
      }
      setIsEditing(false);
      Alert.alert('نجاح', 'تم تحديث الملف الشخصي والمتجر بنجاح');
    } catch (error: any) {
      Alert.alert('خطأ', error.message || 'فشل التحديث');
    }
  };

  const handlePickOnMap = () => {
    router.push('/map-picker');
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 100 }
        ]}
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={[Colors.orange, '#FF8C42']}
          style={[styles.header, { paddingTop: insets.top + 20 }]}
        >
          <View style={styles.avatarContainer}>
            <Ionicons name="storefront" size={60} color={Colors.white} />
          </View>
          <Text style={styles.headerName}>{store?.nameAr || currentUser?.name}</Text>
          <Text style={styles.headerRole}>صاحب متجر</Text>
        </LinearGradient>

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>معلومات الحساب</Text>
            <TouchableOpacity onPress={() => isEditing ? handleSave() : setIsEditing(true)}>
              <Text style={styles.editButtonText}>
                {updateStoreMutation.isPending ? 'جاري الحفظ...' : (isEditing ? 'حفظ' : 'تعديل')}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>اسم المالك</Text>
            <TextInput
              style={[styles.input, !isEditing && styles.inputDisabled]}
              value={name}
              onChangeText={setName}
              editable={isEditing}
              textAlign="right"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>رقم الجوال</Text>
            <TextInput
              style={[styles.input, !isEditing && styles.inputDisabled]}
              value={phone}
              onChangeText={setPhone}
              editable={isEditing}
              keyboardType="phone-pad"
              textAlign="right"
            />
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>معلومات المتجر</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>اسم المتجر</Text>
            <TextInput
              style={[styles.input, !isEditing && styles.inputDisabled]}
              value={storeName}
              onChangeText={setStoreName}
              editable={isEditing}
              textAlign="right"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>موقع المتجر على الخريطة</Text>
            <TouchableOpacity style={styles.mapPickerBtn} onPress={handlePickOnMap}>
              <Ionicons name="map" size={20} color={storeLat ? Colors.success : Colors.teal} />
              <Text style={[styles.mapPickerText, storeLat && styles.mapPickerTextSet]}>
                {storeLat ? `📍 ${storeAddress || 'تم تحديد الموقع'}` : 'اضغط لتحديد موقع المتجر على الخريطة'}
              </Text>
              <Ionicons name="chevron-forward" size={16} color={Colors.text3} />
            </TouchableOpacity>
            {storeLat && storeLng && (
              <Text style={styles.coordsText}>{storeLat.toFixed(5)}, {storeLng.toFixed(5)}</Text>
            )}
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>العنوان (نصي)</Text>
            <TextInput
              style={[styles.input, !isEditing && styles.inputDisabled]}
              value={storeAddress}
              onChangeText={setStoreAddress}
              editable={isEditing}
              textAlign="right"
              multiline
            />
          </View>

          <View style={styles.row}>
            <View style={[styles.inputGroup, { flex: 1, marginLeft: 10 }]}>
              <Text style={styles.label}>رسوم التوصيل</Text>
              <TextInput
                style={[styles.input, !isEditing && styles.inputDisabled]}
                value={deliveryFee}
                onChangeText={setDeliveryFee}
                editable={isEditing}
                keyboardType="numeric"
                textAlign="right"
              />
            </View>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.label}>وقت التوصيل</Text>
              <TextInput
                style={[styles.input, !isEditing && styles.inputDisabled]}
                value={deliveryTime}
                onChangeText={setDeliveryTime}
                editable={isEditing}
                placeholder="مثال: 30-45"
                textAlign="right"
              />
            </View>
          </View>

          <View style={styles.switchRow}>
            <Text style={styles.label}>حالة المتجر (مفتوح/مغلق)</Text>
            <Switch
              value={isOpen}
              onValueChange={setIsOpen}
              disabled={!isEditing}
              trackColor={{ false: Colors.border, true: Colors.success }}
            />
          </View>
        </View>

        <TouchableOpacity style={styles.logoutButton} onPress={logout}>
          <Ionicons name="log-out-outline" size={24} color={Colors.error} />
          <Text style={styles.logoutText}>تسجيل الخروج</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.surface2,
  },
  scrollContent: {
    flexGrow: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    alignItems: 'center',
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  avatarContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },
  headerName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.white,
    marginBottom: 5,
  },
  headerRole: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.8)',
  },
  card: {
    backgroundColor: Colors.white,
    marginHorizontal: 20,
    marginTop: -20,
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  cardHeader: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.text,
    textAlign: 'right',
  },
  editButtonText: {
    color: Colors.orange,
    fontWeight: '600',
  },
  inputGroup: {
    marginBottom: 15,
  },
  row: {
    flexDirection: 'row-reverse',
  },
  switchRow: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  label: {
    fontSize: 14,
    color: Colors.text2,
    marginBottom: 5,
    textAlign: 'right',
  },
  input: {
    backgroundColor: Colors.surface2,
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    color: Colors.text,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  inputDisabled: {
    backgroundColor: Colors.surface3,
    color: Colors.text3,
  },
  mapPickerBtn: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.surface2,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.teal + '50',
    borderStyle: 'dashed',
  },
  mapPickerText: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Cairo_600SemiBold',
    color: Colors.teal,
    textAlign: 'right',
  },
  mapPickerTextSet: {
    color: Colors.text,
  },
  coordsText: {
    fontSize: 11,
    color: Colors.text3,
    textAlign: 'right',
    marginTop: 4,
    fontFamily: 'Cairo_400Regular',
  },
  logoutButton: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.white,
    marginHorizontal: 20,
    padding: 15,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: Colors.error + '40',
  },
  logoutText: {
    marginRight: 10,
    fontSize: 16,
    fontWeight: '600',
    color: Colors.error,
  },
});

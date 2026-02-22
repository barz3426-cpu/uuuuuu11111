import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '@/constants/colors';
import { useAuth } from '@/context/AuthContext';
import { useApp } from '@/context/AppContext';
import { LinearGradient } from 'expo-linear-gradient';

export default function AdminProfileScreen() {
  const insets = useSafeAreaInsets();
  const { currentUser, logout } = useAuth();
  const { stores, orders } = useApp();

  // For total users, we'd ideally have an admin query, 
  // but we can use orders/stores counts for stats.
  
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
          colors={['#7C3AED', '#5B21B6']}
          style={[styles.header, { paddingTop: insets.top + 20 }]}
        >
          <View style={styles.avatarContainer}>
            <Ionicons name="shield-checkmark" size={60} color={Colors.white} />
          </View>
          <Text style={styles.headerName}>{currentUser?.name}</Text>
          <Text style={styles.headerRole}>المسؤول</Text>
        </LinearGradient>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>معلومات المسؤول</Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>الاسم</Text>
            <Text style={styles.infoValue}>{currentUser?.name}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>البريد الإلكتروني</Text>
            <Text style={styles.infoValue}>{currentUser?.email}</Text>
          </View>
        </View>

        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Ionicons name="storefront" size={24} color="#7C3AED" />
            <Text style={styles.statValue}>{stores.length}</Text>
            <Text style={styles.statLabel}>إجمالي المتاجر</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="receipt" size={24} color="#7C3AED" />
            <Text style={styles.statValue}>{orders.length}</Text>
            <Text style={styles.statLabel}>إجمالي الطلبات</Text>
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
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.text,
    textAlign: 'right',
    marginBottom: 20,
  },
  infoRow: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  infoLabel: {
    fontSize: 14,
    color: Colors.text2,
  },
  infoValue: {
    fontSize: 16,
    color: Colors.text,
    fontWeight: '500',
  },
  statsContainer: {
    flexDirection: 'row-reverse',
    marginHorizontal: 20,
    gap: 15,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.white,
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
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
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.text,
    marginVertical: 5,
  },
  statLabel: {
    fontSize: 12,
    color: Colors.text2,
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

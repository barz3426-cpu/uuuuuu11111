import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  Dimensions,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  withSpring,
} from 'react-native-reanimated';
import { useApp } from '@/context/AppContext';
import { Colors } from '@/constants/colors';

const { width, height } = Dimensions.get('window');

const ROLES = [
  {
    id: 'customer',
    label: 'زبون',
    subtitle: 'تصفح الخدمات والطلب',
    icon: 'person' as const,
    color: Colors.teal,
    gradient: ['#00B4A6', '#007A70'] as const,
    route: '/(customer)',
  },
  {
    id: 'store',
    label: 'صاحب متجر',
    subtitle: 'إدارة متجرك وطلباتك',
    icon: 'storefront' as const,
    color: Colors.orange,
    gradient: ['#FF6B35', '#CC4A1A'] as const,
    route: '/(store)',
  },
  {
    id: 'driver',
    label: 'مندوب توصيل',
    subtitle: 'استقبال وتوصيل الطلبات',
    icon: 'bicycle' as const,
    color: Colors.warning,
    gradient: ['#F59E0B', '#B45309'] as const,
    route: '/(driver)',
  },
  {
    id: 'admin',
    label: 'المشرف',
    subtitle: 'إدارة النظام والمتابعة',
    icon: 'shield-checkmark' as const,
    color: '#7C3AED',
    gradient: ['#7C3AED', '#5B21B6'] as const,
    route: '/(admin)',
  },
];

function RoleCard({ role, index }: { role: typeof ROLES[0]; index: number }) {
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(40);

  useEffect(() => {
    opacity.value = withDelay(300 + index * 100, withTiming(1, { duration: 400 }));
    translateY.value = withDelay(300 + index * 100, withSpring(0, { damping: 15 }));
  }, []);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  const { setRole } = useApp();

  return (
    <Animated.View style={[styles.roleCardWrap, animStyle]}>
      <Pressable
        style={({ pressed }) => [styles.roleCard, { opacity: pressed ? 0.9 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] }]}
        onPress={() => {
          setRole(role.id as any);
          router.replace(role.route as any);
        }}
      >
        <LinearGradient colors={role.gradient as any} style={styles.roleCardGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
          <View style={styles.roleIconBg}>
            <Ionicons name={role.icon} size={28} color="#fff" />
          </View>
          <View style={styles.roleText}>
            <Text style={styles.roleLabel}>{role.label}</Text>
            <Text style={styles.roleSub}>{role.subtitle}</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="rgba(255,255,255,0.7)" />
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}

export default function RoleSelectScreen() {
  const insets = useSafeAreaInsets();
  const titleOpacity = useSharedValue(0);
  const titleY = useSharedValue(-20);

  useEffect(() => {
    titleOpacity.value = withTiming(1, { duration: 600 });
    titleY.value = withSpring(0, { damping: 12 });
  }, []);

  const titleStyle = useAnimatedStyle(() => ({
    opacity: titleOpacity.value,
    transform: [{ translateY: titleY.value }],
  }));

  return (
    <LinearGradient colors={['#0B1929', '#102240', '#0D2B4E']} style={styles.container}>
      <View style={[styles.inner, { paddingTop: (Platform.OS === 'web' ? 67 : insets.top) + 20, paddingBottom: Platform.OS === 'web' ? 34 : insets.bottom + 20 }]}>
        <Animated.View style={[styles.header, titleStyle]}>
          <View style={styles.logoWrap}>
            <LinearGradient colors={['#00B4A6', '#007A70']} style={styles.logoCircle}>
              <Ionicons name="apps" size={32} color="#fff" />
            </LinearGradient>
          </View>
          <Text style={styles.appName}>خدماتي</Text>
          <Text style={styles.tagline}>جميع الخدمات في مكان واحد</Text>
        </Animated.View>

        <View style={styles.rolesSection}>
          <Text style={styles.chooseLbl}>اختر دورك</Text>
          {ROLES.map((role, i) => (
            <RoleCard key={role.id} role={role} index={i} />
          ))}
        </View>

        <Animated.View style={[styles.footer, titleStyle]}>
          <Text style={styles.footerText}>نطاق خدمة 10 كم • متاح 24/7</Text>
        </Animated.View>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  inner: { flex: 1, paddingHorizontal: 24 },
  header: { alignItems: 'center', marginBottom: 40 },
  logoWrap: { marginBottom: 16 },
  logoCircle: {
    width: 72,
    height: 72,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#00B4A6',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  appName: {
    fontSize: 36,
    fontFamily: 'Cairo_700Bold',
    color: '#fff',
    letterSpacing: 1,
  },
  tagline: {
    fontSize: 15,
    fontFamily: 'Cairo_400Regular',
    color: 'rgba(255,255,255,0.6)',
    marginTop: 4,
  },
  rolesSection: { flex: 1, gap: 14 },
  chooseLbl: {
    fontSize: 14,
    fontFamily: 'Cairo_600SemiBold',
    color: 'rgba(255,255,255,0.5)',
    textAlign: 'right',
    marginBottom: 4,
    letterSpacing: 1,
  },
  roleCardWrap: {},
  roleCard: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  roleCardGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    gap: 16,
  },
  roleIconBg: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleText: { flex: 1, alignItems: 'flex-start' },
  roleLabel: {
    fontSize: 18,
    fontFamily: 'Cairo_700Bold',
    color: '#fff',
  },
  roleSub: {
    fontSize: 13,
    fontFamily: 'Cairo_400Regular',
    color: 'rgba(255,255,255,0.75)',
    marginTop: 2,
  },
  footer: { alignItems: 'center', paddingTop: 20 },
  footerText: {
    fontSize: 13,
    fontFamily: 'Cairo_400Regular',
    color: 'rgba(255,255,255,0.35)',
  },
});

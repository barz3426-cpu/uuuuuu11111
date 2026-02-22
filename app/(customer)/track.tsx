import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, StyleSheet, Pressable, Platform,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '@/constants/colors';
import { useApp, Order } from '@/context/AppContext';
import MapWebView, { MapWebViewRef } from '@/components/MapWebView';
import { apiRequest } from '@/lib/query-client';

const MAPBOX_TOKEN = process.env.EXPO_PUBLIC_MAPBOX_TOKEN ?? '';

// Simulated restaurant coords per store (matching driver map)
const STORE_COORDS: Record<string, [number, number]> = {
  's1': [44.3661, 33.3152], 's2': [44.3802, 33.3406],
  's3': [44.3421, 33.2988], 's4': [44.4101, 33.3521],
  's5': [44.3950, 33.3210], 's6': [44.3580, 33.3680],
  's7': [44.3280, 33.2850], 's8': [44.4250, 33.3380],
  's9': [44.3720, 33.3050], 's10': [44.3890, 33.3290],
};

function getRestaurantCoords(order: Order): [number, number] {
  return STORE_COORDS[order.storeId] ?? [46.6753, 24.6877];
}

function getCustomerCoords(order: Order): [number, number] {
  const base = getRestaurantCoords(order);
  const seed = parseInt(order.id.slice(-4), 16) / 65535;
  return [base[0] + (seed - 0.5) * 0.06, base[1] + (seed - 0.5) * 0.05];
}

function buildTrackMapHTML(token: string, order: Order): string {
  const customerCoords = getCustomerCoords(order);
  const restaurantCoords = getRestaurantCoords(order);

  return `<!DOCTYPE html><html><head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1.0,user-scalable=no"/>
  <script src="https://api.mapbox.com/mapbox-gl-js/v3.4.0/mapbox-gl.js"><\/script>
  <link href="https://api.mapbox.com/mapbox-gl-js/v3.4.0/mapbox-gl.css" rel="stylesheet"/>
  <style>
    *{margin:0;padding:0;box-sizing:border-box}
    html,body{width:100%;height:100%;overflow:hidden;font-family:system-ui,sans-serif}
    #map{width:100%;height:100%}
    #loader{position:fixed;inset:0;z-index:999;background:#f4f6fa;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px}
    .spin{width:44px;height:44px;border:4px solid #e2e8f0;border-top-color:#0EA5E9;border-radius:50%;animation:spin .8s linear infinite}
    @keyframes spin{to{transform:rotate(360deg)}}
  </style>
</head>
<body>
  <div id="loader"><div class="spin"></div></div>
  <div id="map"></div>
  <script>
    var customerCoords = ${JSON.stringify(customerCoords)};
    var restaurantCoords = ${JSON.stringify(restaurantCoords)};
    var driverMarker = null;

    function hideLoader(){ var el=document.getElementById('loader');if(el)el.style.display='none'; }

    mapboxgl.accessToken='${token}';
    var map = new mapboxgl.Map({
      container:'map',
      style:'mapbox://styles/mapbox/streets-v12',
      center: customerCoords,
      zoom: 13,
      attributionControl: false
    });

    map.on('load', function(){
      hideLoader();
      
      // Customer marker
      var elCust = document.createElement('div');
      elCust.style.cssText='width:32px;height:32px;background:#0EA5E9;border-radius:50%;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.2);display:flex;align-items:center;justify-content:center;font-size:16px;';
      elCust.innerHTML='🏠';
      new mapboxgl.Marker({element:elCust}).setLngLat(customerCoords).addTo(map);

      // Restaurant marker
      var elRest = document.createElement('div');
      elRest.style.cssText='width:32px;height:32px;background:#F59E0B;border-radius:50%;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.2);display:flex;align-items:center;justify-content:center;font-size:16px;';
      elRest.innerHTML='🍳';
      new mapboxgl.Marker({element:elRest}).setLngLat(restaurantCoords).addTo(map);
    });

    window.addEventListener('message', function(e){
      try {
        var msg = typeof e.data==='string' ? JSON.parse(e.data) : e.data;
        if(msg.type === 'UPDATE_DRIVER_LOCATION') {
          updateDriverMarker(msg.lng, msg.lat);
        }
      } catch(err){}
    });

    function updateDriverMarker(lng, lat) {
      if(!driverMarker) {
        var el = document.createElement('div');
        el.style.cssText='width:40px;height:40px;background:#0EA5E9;border-radius:50%;border:3px solid white;box-shadow:0 4px 12px rgba(14,165,233,0.4);display:flex;align-items:center;justify-content:center;font-size:20px;z-index:10;';
        el.innerHTML='🚗';
        driverMarker = new mapboxgl.Marker({element:el}).setLngLat([lng, lat]).addTo(map);
      } else {
        driverMarker.setLngLat([lng, lat]);
      }
      
      // Optionally adjust bounds to show both driver and customer
      var bounds = new mapboxgl.LngLatBounds();
      bounds.extend(customerCoords);
      bounds.extend([lng, lat]);
      map.fitBounds(bounds, {padding: 100, maxZoom: 15});
    }
  </script>
</body></html>`;
}

export default function TrackScreen() {
  const router = useRouter();
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const insets = useSafeAreaInsets();
  const { orders } = useApp();
  const mapRef = useRef<MapWebViewRef>(null);
  const [driverLoc, setDriverLoc] = useState<{ lat: number; lng: number } | null>(null);
  const [eta, setEta] = useState<number | null>(null);
  const [distance, setDistance] = useState<string | null>(null);

  const order = orders.find(o => o.id === orderId);

  useEffect(() => {
    if (!orderId) return;

    const fetchLocation = async () => {
      try {
        const res = await apiRequest('GET', `/api/driver/location/${orderId}`);
        const data = await res.json();
        if (data.lat && data.lng) {
          setDriverLoc({ lat: data.lat, lng: data.lng });
          mapRef.current?.send({
            type: 'UPDATE_DRIVER_LOCATION',
            lat: data.lat,
            lng: data.lng
          });

          // Simple ETA calculation based on distance to customer
          if (order) {
            const customerCoords = getCustomerCoords(order);
            const d = calculateDistance(data.lat, data.lng, customerCoords[1], customerCoords[0]);
            setDistance(d.toFixed(1));
            setEta(Math.round(d * 3)); // Assume 3 min per km
          }
        }
      } catch (err) {
        console.error('Error fetching driver location:', err);
      }
    };

    fetchLocation();
    const interval = setInterval(fetchLocation, 5000);
    return () => clearInterval(interval);
  }, [orderId, order]);

  // Haversine formula for distance in km
  function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  if (!order) {
    return (
      <View style={styles.errorContainer}>
        <Text>الطلب غير موجود</Text>
        <Pressable onPress={() => router.back()}>
          <Text style={{ color: Colors.teal, marginTop: 10 }}>العودة</Text>
        </Pressable>
      </View>
    );
  }

  const topPad = Platform.OS === 'web' ? 67 : insets.top;
  const bottomPad = Platform.OS === 'web' ? 34 : insets.bottom;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 10 }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-forward" size={28} color="#fff" />
        </Pressable>
        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle}>تتبع المندوب</Text>
          <Text style={styles.headerSub}>طلب رقم #{order.id.slice(-6).toUpperCase()}</Text>
        </View>
      </View>

      {/* Map */}
      <View style={styles.mapContainer}>
        <MapWebView
          ref={mapRef}
          html={buildTrackMapHTML(MAPBOX_TOKEN, order)}
          style={styles.map}
          onMessage={() => {}}
        />
        
        {/* Status Banner */}
        <View style={styles.statusBanner}>
          <LinearGradient colors={['rgba(12,74,110,0.9)', 'rgba(12,74,110,0.8)']} style={styles.statusGrad}>
            <View style={styles.statusIcon}>
              <Ionicons name="bicycle" size={24} color={Colors.teal} />
            </View>
            <View>
              <Text style={styles.statusTitle}>المندوب في الطريق إليك</Text>
              <Text style={styles.statusDetail}>
                {eta ? `الوصول المتوقع: ${eta} دقيقة` : 'جاري تحديد الموقع...'}
                {distance ? ` • يبعد ${distance} كم` : ''}
              </Text>
            </View>
          </LinearGradient>
        </View>
      </View>

      {/* Info Card */}
      <View style={[styles.infoCard, { paddingBottom: bottomPad + 20 }]}>
        <View style={styles.driverInfo}>
          <View style={styles.driverAvatar}>
            <Ionicons name="person" size={30} color={Colors.text3} />
          </View>
          <View style={styles.driverText}>
            <Text style={styles.driverName}>مندوب التوصيل</Text>
            <Text style={styles.driverStatus}>نشط الآن</Text>
          </View>
          <Pressable style={styles.callBtn}>
            <Ionicons name="call" size={20} color={Colors.teal} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0C4A6E' },
  errorContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 15,
    backgroundColor: '#0C4A6E', zIndex: 10
  },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerInfo: { flex: 1, alignItems: 'flex-end' },
  headerTitle: { fontSize: 18, fontFamily: 'Cairo_700Bold', color: '#fff' },
  headerSub: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: 'rgba(255,255,255,0.6)' },
  
  mapContainer: { flex: 1, position: 'relative' },
  map: { flex: 1 },
  
  statusBanner: {
    position: 'absolute', top: 20, left: 20, right: 20,
    borderRadius: 16, overflow: 'hidden',
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 10, elevation: 5
  },
  statusGrad: { flexDirection: 'row-reverse', alignItems: 'center', padding: 15, gap: 15 },
  statusIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: 'rgba(14,165,233,0.1)', alignItems: 'center', justifyContent: 'center' },
  statusTitle: { fontSize: 15, fontFamily: 'Cairo_700Bold', color: '#fff', textAlign: 'right' },
  statusDetail: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: 'rgba(255,255,255,0.7)', textAlign: 'right', marginTop: 2 },
  
  infoCard: {
    backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 20, shadowColor: '#000', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 5
  },
  driverInfo: { flexDirection: 'row-reverse', alignItems: 'center' },
  driverAvatar: { width: 50, height: 50, borderRadius: 25, backgroundColor: Colors.surface2, alignItems: 'center', justifyContent: 'center' },
  driverText: { flex: 1, marginRight: 15, alignItems: 'flex-end' },
  driverName: { fontSize: 16, fontFamily: 'Cairo_700Bold', color: Colors.text },
  driverStatus: { fontSize: 12, fontFamily: 'Cairo_400Regular', color: Colors.success },
  callBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.surface2, alignItems: 'center', justifyContent: 'center' }
});

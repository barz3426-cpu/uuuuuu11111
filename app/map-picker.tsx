import React, { useRef, useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, Pressable, Platform,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import WebView from 'react-native-webview';
import { Colors } from '@/constants/colors';
import { useApp } from '@/context/AppContext';

const MAPBOX_TOKEN = process.env.EXPO_PUBLIC_MAPBOX_TOKEN ?? '';

const RIYADH_LNG = 46.6753;
const RIYADH_LAT = 24.6877;

function buildMapHTML(token: string): string {
  return `<!DOCTYPE html>
<html dir="rtl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=no" />
  <title>اختر موقعك</title>
  <script src="https://api.mapbox.com/mapbox-gl-js/v3.4.0/mapbox-gl.js"><\/script>
  <link href="https://api.mapbox.com/mapbox-gl-js/v3.4.0/mapbox-gl.css" rel="stylesheet" />
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { width: 100%; height: 100%; overflow: hidden; background: #e8ecf0; font-family: system-ui, sans-serif; }
    #map { width: 100%; height: 100%; }

    #loading-screen {
      position: fixed; inset: 0; z-index: 999;
      background: #f4f6fa;
      display: flex; flex-direction: column;
      align-items: center; justify-content: center; gap: 16px;
    }
    .spinner {
      width: 48px; height: 48px; border: 4px solid #e2e8f0;
      border-top-color: #00B4A6; border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
    #loading-screen p { font-size: 15px; color: #64748b; font-weight: 600; }

    .center-pin {
      position: absolute; top: 50%; left: 50%;
      transform: translate(-50%, -100%);
      pointer-events: none; z-index: 10;
      display: flex; flex-direction: column; align-items: center;
    }
    .pin-icon {
      width: 44px; height: 44px;
      background: #00B4A6; border-radius: 50% 50% 50% 0;
      transform: rotate(-45deg);
      border: 3px solid white;
      box-shadow: 0 4px 16px rgba(0,0,0,0.35);
      display: flex; align-items: center; justify-content: center;
    }
    .pin-inner { width: 14px; height: 14px; background: white; border-radius: 50%; }
    .pin-shadow {
      width: 16px; height: 6px;
      background: rgba(0,0,0,0.25); border-radius: 50%; margin-top: 4px;
    }

    .confirm-bar {
      position: absolute; bottom: 0; left: 0; right: 0;
      padding: 14px 16px 28px;
      background: linear-gradient(transparent, rgba(0,0,0,0.7) 30%);
      z-index: 20;
    }
    .confirm-btn {
      background: #00B4A6; color: white; border: none;
      border-radius: 16px; width: 100%; padding: 16px;
      font-size: 17px; font-weight: 700; cursor: pointer;
      display: flex; align-items: center; justify-content: center; gap: 8px;
      box-shadow: 0 4px 20px rgba(0,180,166,0.5);
    }
    .confirm-btn:active { opacity: 0.85; }

    .address-bubble {
      background: white; border-radius: 14px; padding: 10px 14px;
      margin-bottom: 10px; display: flex; align-items: center; gap: 8px;
      font-size: 13px; color: #1a2942; font-weight: 600; min-height: 42px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.15); direction: rtl;
    }
    .addr-text { flex: 1; text-align: right; line-height: 1.4; }
    .addr-loading { color: #999; font-weight: 400; font-style: italic; }

    .locate-btn {
      position: absolute; bottom: 150px; right: 14px;
      width: 48px; height: 48px; background: white; border-radius: 14px;
      border: none; box-shadow: 0 2px 12px rgba(0,0,0,0.2);
      font-size: 22px; cursor: pointer;
      display: flex; align-items: center; justify-content: center; z-index: 20;
    }
    .locate-btn:active { opacity: 0.7; }
    .mapboxgl-ctrl-group { display: none !important; }
  </style>
</head>
<body>
  <div id="loading-screen">
    <div class="spinner"></div>
    <p>جاري تحميل الخريطة...</p>
  </div>

  <div id="map"></div>

  <div class="center-pin">
    <div class="pin-icon"><div class="pin-inner"></div></div>
    <div class="pin-shadow"></div>
  </div>

  <button class="locate-btn" onclick="geolocate()">📍</button>

  <div class="confirm-bar">
    <div class="address-bubble">
      <span style="font-size:18px;flex-shrink:0">📌</span>
      <span class="addr-text addr-loading" id="addr-text">حرّك الخريطة لتحديد موقعك</span>
    </div>
    <button class="confirm-btn" onclick="confirmLocation()">
      ✓ &nbsp; تأكيد الموقع
    </button>
  </div>

  <script>
    function postMsg(payload) {
      var msg = JSON.stringify(payload);
      try {
        if (window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage(msg);
        } else {
          window.parent.postMessage(msg, '*');
        }
      } catch(e) {}
    }

    function hideLoader() {
      var el = document.getElementById('loading-screen');
      if (el) el.style.display = 'none';
      postMsg({ type: 'MAP_READY' });
    }

    // Safety timeout: hide loader after 8s no matter what
    var loaderTimeout = setTimeout(hideLoader, 8000);

    mapboxgl.accessToken = '${token}';

    var currentLng = ${RIYADH_LNG};
    var currentLat = ${RIYADH_LAT};
    var geocodeTimer = null;
    var currentAddress = '';

    var map = new mapboxgl.Map({
      container: 'map',
      style: 'mapbox://styles/mapbox/streets-v12',
      center: [currentLng, currentLat],
      zoom: 13,
      attributionControl: false,
      fadeDuration: 0,
    });

    map.on('load', function() {
      clearTimeout(loaderTimeout);
      hideLoader();
      reverseGeocode(currentLng, currentLat);
    });

    map.on('error', function(e) {
      clearTimeout(loaderTimeout);
      hideLoader();
    });

    map.on('movestart', function() {
      document.getElementById('addr-text').textContent = 'جاري التحديث...';
      document.getElementById('addr-text').className = 'addr-text addr-loading';
    });

    map.on('moveend', function() {
      var c = map.getCenter();
      currentLng = c.lng;
      currentLat = c.lat;
      clearTimeout(geocodeTimer);
      geocodeTimer = setTimeout(function() { reverseGeocode(currentLng, currentLat); }, 500);
    });

    function reverseGeocode(lng, lat) {
      var url = 'https://api.mapbox.com/geocoding/v5/mapbox.places/' + lng + ',' + lat + '.json?access_token=${token}&language=ar&types=place,locality,neighborhood,address&limit=1';
      fetch(url).then(function(res) {
        return res.json();
      }).then(function(data) {
        if (data.features && data.features.length > 0) {
          currentAddress = data.features[0].place_name;
        } else {
          currentAddress = lat.toFixed(5) + ', ' + lng.toFixed(5);
        }
        document.getElementById('addr-text').textContent = currentAddress;
        document.getElementById('addr-text').className = 'addr-text';
      }).catch(function() {
        currentAddress = lat.toFixed(5) + ', ' + lng.toFixed(5);
        document.getElementById('addr-text').textContent = currentAddress;
        document.getElementById('addr-text').className = 'addr-text';
      });
    }

    function geolocate() {
      if (!navigator.geolocation) return;
      navigator.geolocation.getCurrentPosition(function(pos) {
        map.flyTo({ center: [pos.coords.longitude, pos.coords.latitude], zoom: 15, speed: 1.5 });
      }, function() {});
    }

    function confirmLocation() {
      var c = map.getCenter();
      postMsg({
        type: 'LOCATION_CONFIRMED',
        lat: c.lat,
        lng: c.lng,
        address: currentAddress || (c.lat.toFixed(5) + ', ' + c.lng.toFixed(5)),
      });
    }
  <\/script>
</body>
</html>`;
}

export default function MapPickerScreen() {
  const insets = useSafeAreaInsets();
  const { setPickedLocation } = useApp();
  const [loading, setLoading] = useState(true);
  const webRef = useRef<any>(null);
  const topPad = Platform.OS === 'web' ? 67 : insets.top;

  // Fallback: dismiss our RN loading overlay after 10s
  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 10000);
    return () => clearTimeout(t);
  }, []);

  const handleMessage = (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'MAP_READY') {
        setLoading(false);
      } else if (data.type === 'LOCATION_CONFIRMED') {
        setPickedLocation({ lat: data.lat, lng: data.lng, address: data.address });
        router.back();
      }
    } catch {}
  };

  if (!MAPBOX_TOKEN) {
    return (
      <View style={styles.container}>
        <View style={[styles.header, { paddingTop: topPad + 10 }]}>
          <Pressable style={styles.backBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-forward" size={22} color="#fff" />
          </Pressable>
          <Text style={styles.headerTitle}>اختر موقعك</Text>
          <View style={{ width: 42 }} />
        </View>
        <View style={styles.errorWrap}>
          <Ionicons name="map-outline" size={56} color={Colors.text3} />
          <Text style={styles.errorTitle}>مفتاح Mapbox غير مضبوط</Text>
          <Text style={styles.errorText}>يرجى إضافة EXPO_PUBLIC_MAPBOX_TOKEN في الإعدادات</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#0B1929', '#0F2340']} style={[styles.header, { paddingTop: topPad + 10 }]}>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-forward" size={22} color="#fff" />
        </Pressable>
        <Text style={styles.headerTitle}>اختر موقعك على الخريطة</Text>
        <View style={{ width: 42 }} />
      </LinearGradient>

      <View style={styles.hint}>
        <Ionicons name="move" size={15} color={Colors.teal} />
        <Text style={styles.hintText}>حرّك الخريطة لتحديد موقع التوصيل بدقة</Text>
      </View>

      <View style={styles.mapWrap}>
        <WebView
          ref={webRef}
          source={{ html: buildMapHTML(MAPBOX_TOKEN) }}
          style={styles.webview}
          onMessage={handleMessage}
          onLoadEnd={() => {
            // Give JS a few seconds to fire MAP_READY; if not, clear after 12s total
            setTimeout(() => setLoading(false), 12000);
          }}
          onError={() => setLoading(false)}
          onHttpError={() => setLoading(false)}
          javaScriptEnabled
          domStorageEnabled
          geolocationEnabled
          allowsInlineMediaPlayback
          mediaPlaybackRequiresUserAction={false}
          originWhitelist={['*']}
          mixedContentMode="always"
          allowsBackForwardNavigationGestures={false}
          cacheEnabled={false}
        />
        {loading && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color={Colors.teal} />
            <Text style={styles.loadingText}>جاري تحميل الخريطة...</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B1929' },
  header: {
    paddingHorizontal: 20, paddingBottom: 14,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  backBtn: {
    width: 42, height: 42, borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { fontSize: 16, fontFamily: 'Cairo_700Bold', color: '#fff', textAlign: 'center', flex: 1, marginHorizontal: 8 },
  hint: {
    flexDirection: 'row', alignItems: 'center', gap: 8, justifyContent: 'center',
    backgroundColor: Colors.teal + '18', paddingVertical: 9, paddingHorizontal: 16,
    borderBottomWidth: 1, borderBottomColor: Colors.teal + '30',
  },
  hintText: { fontSize: 13, fontFamily: 'Cairo_600SemiBold', color: Colors.teal },
  mapWrap: { flex: 1, position: 'relative' },
  webview: { flex: 1, backgroundColor: '#e8ecf0' },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#f4f6fa',
    alignItems: 'center', justifyContent: 'center', gap: 14, zIndex: 10,
  },
  loadingText: { fontSize: 15, fontFamily: 'Cairo_600SemiBold', color: Colors.text3 },
  errorWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, paddingHorizontal: 40 },
  errorTitle: { fontSize: 20, fontFamily: 'Cairo_700Bold', color: '#fff' },
  errorText: { fontSize: 14, fontFamily: 'Cairo_400Regular', color: 'rgba(255,255,255,0.6)', textAlign: 'center' },
});

import React, { forwardRef, useImperativeHandle, useRef } from 'react';
import WebView from 'react-native-webview';
import { StyleProp, ViewStyle, Platform, View, Text, StyleSheet } from 'react-native';

export interface MapWebViewRef {
  send: (msg: object) => void;
}

interface Props {
  html: string;
  onMessage: (event: any) => void;
  onError?: () => void;
  style?: StyleProp<ViewStyle>;
}

const MapWebView = forwardRef<MapWebViewRef, Props>(function MapWebView(
  { html, onMessage, onError, style }, ref
) {
  const webRef = useRef<WebView>(null);

  useImperativeHandle(ref, () => ({
    send: (msg: object) => {
      const js = `
        (function(){
          try { window.dispatchEvent(new MessageEvent('message', { data: ${JSON.stringify(JSON.stringify(msg))} })); }
          catch(e){}
        })();
        true;
      `;
      if (Platform.OS === 'web') {
        const iframe = document.getElementsByTagName('iframe')[0];
        if (iframe && iframe.contentWindow) {
          iframe.contentWindow.postMessage(msg, '*');
        }
      } else {
        webRef.current?.injectJavaScript(js);
      }
    },
  }));

  if (Platform.OS === 'web') {
    return (
      <View style={[styles.container, style]}>
        <iframe
          srcDoc={html}
          style={{ width: '100%', height: '100%', border: 'none' }}
          onLoad={() => {
            window.addEventListener('message', (e) => {
              if (e.data && typeof e.data === 'object') {
                onMessage({ nativeEvent: { data: JSON.stringify(e.data) } });
              }
            });
          }}
        />
      </View>
    );
  }

  return (
    <WebView
      ref={webRef}
      source={{ html }}
      style={style}
      onMessage={onMessage}
      onError={onError}
      onHttpError={onError}
      javaScriptEnabled
      domStorageEnabled
      geolocationEnabled
      allowsInlineMediaPlayback
      mediaPlaybackRequiresUserAction={false}
      originWhitelist={['*']}
      mixedContentMode="always"
      cacheEnabled={false}
      allowsBackForwardNavigationGestures={false}
    />
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: 'hidden',
  },
});

export default MapWebView;

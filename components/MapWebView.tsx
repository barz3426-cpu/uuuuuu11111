import React, { forwardRef, useImperativeHandle, useRef } from 'react';
import WebView from 'react-native-webview';
import { StyleProp, ViewStyle } from 'react-native';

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
      webRef.current?.injectJavaScript(js);
    },
  }));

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

export default MapWebView;

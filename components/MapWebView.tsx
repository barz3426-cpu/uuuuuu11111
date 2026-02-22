import React from 'react';
import WebView from 'react-native-webview';
import { StyleProp, ViewStyle } from 'react-native';

interface Props {
  html: string;
  onMessage: (event: any) => void;
  onError?: () => void;
  style?: StyleProp<ViewStyle>;
}

export default function MapWebView({ html, onMessage, onError, style }: Props) {
  return (
    <WebView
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
}

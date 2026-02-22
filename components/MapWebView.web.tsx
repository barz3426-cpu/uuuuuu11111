import React, { useEffect, useRef, useCallback } from 'react';
import { StyleProp, ViewStyle } from 'react-native';

interface Props {
  html: string;
  onMessage: (event: any) => void;
  onError?: () => void;
  style?: StyleProp<ViewStyle>;
}

export default function MapWebView({ html, onMessage, onError, style }: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  const stableOnMessage = useCallback(onMessage, []);

  useEffect(() => {
    const handleMessage = (e: MessageEvent) => {
      if (typeof e.data === 'string') {
        stableOnMessage({ nativeEvent: { data: e.data } });
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [stableOnMessage]);

  useEffect(() => {
    if (!containerRef.current) return;

    const iframe = document.createElement('iframe');
    iframe.style.cssText = 'width:100%;height:100%;border:none;display:block;';
    iframe.srcdoc = html;
    iframe.sandbox = 'allow-scripts allow-same-origin allow-forms allow-popups allow-modals' as any;

    iframe.onerror = () => onError?.();

    containerRef.current.innerHTML = '';
    containerRef.current.appendChild(iframe);
    iframeRef.current = iframe;

    return () => {
      iframeRef.current = null;
    };
  }, [html]);

  const flatStyle = (style as React.CSSProperties) ?? {};

  return (
    <div
      ref={containerRef}
      style={{
        flex: 1,
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        backgroundColor: '#e8ecf0',
        ...flatStyle,
      }}
    />
  );
}

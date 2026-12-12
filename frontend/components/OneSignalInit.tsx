'use client';

import { useEffect } from 'react';
import OneSignal from 'react-onesignal';

export function OneSignalInit() {
  useEffect(() => {
    if (typeof window !== 'undefined') {
      OneSignal.init({
        appId: '76a9eb02-6ff6-4c72-90ad-9aef0690aa3e',
        serviceWorkerPath: '/onesignal/OneSignalSDKWorker.js',
        serviceWorkerParam: { scope: '/onesignal/' },
        allowLocalhostAsSecureOrigin: true,
      }).then(() => {
        console.log('OneSignal initialized');
      }).catch((err) => {
        console.error('OneSignal init failed:', err);
      });
    }
  }, []);

  return null;
}

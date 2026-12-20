// @ts-nocheck
'use client';

import { useEffect } from 'react';

export function OneSignalInit() {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.__onesignalInitialized) return;
    window.__onesignalInitialized = true;

    import('react-onesignal')
      .then(async (module) => {
        const OneSignal = module.default;

        await OneSignal.init({
          appId: '76a9eb02-6ff6-4c72-90ad-9aef0690aa3e',
          serviceWorkerPath: '/onesignal/OneSignalSDKWorker.js',
          serviceWorkerParam: { scope: '/onesignal/' },
          allowLocalhostAsSecureOrigin: true,
        });

        console.log('[OneSignal] Initialized successfully.');

        try {
          await OneSignal.Notifications.requestPermission();
        } catch (permErr) {
          console.warn('[OneSignal] Permission prompt skipped:', permErr);
        }
      })
      .catch((error) => {
        console.error('[OneSignal] Initialization failed:', error);
      });
  }, []);

  return null;
}

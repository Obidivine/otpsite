// frontend/components/OneSignalInit.tsx
'use client';

import { useEffect } from 'react';
import dynamic from 'next/dynamic';

// This is the key: it tells Next.js to only load the library on the client
const OneSignal = dynamic(() => import('react-onesignal'), {
  ssr: false,
});

export function OneSignalInit() {
  useEffect(() => {
    if (typeof window !== 'undefined') {
      // Because OneSignal is now dynamically imported, it exists here
      OneSignal.init({
        appId: '76a9eb02-6ff6-4c72-90ad-9aef0690aa3e', // Your App ID
        serviceWorkerPath: '/onesignal/OneSignalSDKWorker.js',
        serviceWorkerParam: { scope: '/onesignal/' },
        allowLocalhostAsSecureOrigin: true,
      })
        .then(() => {
          console.log('OneSignal initialized successfully.');
        })
        .catch((error) => {
          console.error('OneSignal initialization failed:', error);
        });
    }
  }, []);

  return null;
}

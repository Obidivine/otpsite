// @ts-nocheck
'use client';

import { useEffect } from 'react';

export function OneSignalInit() {
  useEffect(() => {
    if (typeof window !== 'undefined') {
      // We use a standard dynamic import here to bypass the Next.js bundler issues
      import('react-onesignal').then((module) => {
        const OneSignal = module.default;
        
        OneSignal.init({
          appId: '76a9eb02-6ff6-4c72-90ad-9aef0690aa3e',
          serviceWorkerPath: '/onesignal/OneSignalSDKWorker.js',
          serviceWorkerParam: { scope: '/onesignal/' },
          allowLocalhostAsSecureOrigin: true,
        })
          .then(() => {
            console.log('OneSignal initialized successfully.');
          })
          .catch((error: any) => {
            console.error('OneSignal initialization failed:', error);
          });
      });
    }
  }, []);

  return null;
}

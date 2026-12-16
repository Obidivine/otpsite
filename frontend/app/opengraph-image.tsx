// frontend/app/opengraph-image.tsx
import { ImageResponse } from 'next/og';

export const alt = 'OTP360 - Your Digital Utility Hub';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          height: '100%',
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#020617', // Deep slate-950
          color: 'white',
          fontFamily: 'sans-serif',
        }}
      >
        {/* Logo/Brand */}
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: 30 }}>
          <span style={{ fontSize: 80, fontWeight: 900, letterSpacing: '-0.05em' }}>OTP360</span>
          <span style={{ fontSize: 80, fontWeight: 900, color: '#3b82f6', letterSpacing: '-0.05em' }}>.store</span>
        </div>
        
        {/* Main Headline */}
        <div style={{ fontSize: 48, fontWeight: 800, color: '#ffffff', marginBottom: 20, textAlign: 'center' }}>
          Your Digital Utility Hub
        </div>
        
        {/* Description */}
        <div style={{ fontSize: 28, color: '#94a3b8', textAlign: 'center', maxWidth: 900, lineHeight: 1.4 }}>
          OTP Verification Numbers📱🚀 · personal Foreign SIM🇺🇸📶· VPNs · Social Logs👤· Boosting 📈⚡️
        </div>

        {/* Bottom Accent Bar */}
        <div style={{ position: 'absolute', bottom: 0, width: '100%', height: 10, backgroundColor: '#3b82f6' }}></div>
      </div>
    ),
    {
      ...size,
    }
  );
}
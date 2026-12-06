// frontend/app/opengraph-image.tsx
import { ImageResponse } from 'next/og';

export const alt = 'OTP360 - Foreign numbers for OTP verification';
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
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: 40 }}>
          <span style={{ fontSize: 80, fontWeight: 900, letterSpacing: '-0.05em' }}>OTP360</span>
          <span style={{ fontSize: 80, fontWeight: 900, color: '#3b82f6', letterSpacing: '-0.05em' }}>.store</span>
        </div>
        <div style={{ fontSize: 36, color: '#94a3b8', textAlign: 'center', maxWidth: 800, lineHeight: 1.4 }}>
          Foreign phone numbers for OTP verification - Whatsapp ✅, Telegram 🔵, signal📤... Pay in Naira, receive codes in seconds.
        </div>
        
        {/* Subtle blue glow bar at the bottom */}
        <div style={{ position: 'absolute', bottom: 0, width: '100%', height: 8, backgroundColor: '#3b82f6' }}></div>
      </div>
    ),
    {
      ...size,
    }
  );
}
// frontend/app/opengraph-image.tsx
import { ImageResponse } from 'next/og';

export const runtime = 'edge';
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
          backgroundColor: '#020617', // Your slate-950 background
          color: 'white',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: 40 }}>
          <span style={{ fontSize: 80, fontWeight: 900 }}>OTP360</span>
          <span style={{ fontSize: 80, fontWeight: 900, color: '#3b82f6' }}>.store</span>
        </div>
        <div style={{ fontSize: 40, color: '#94a3b8', textAlign: 'center', maxWidth: 800 }}>
          Foreign phone numbers for OTP verification. Pay in Naira, get codes in seconds.
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
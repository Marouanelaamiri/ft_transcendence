import React from 'react';

interface ToxicityBannerProps {
  message: string;
}

export default function ToxicityBanner({
  message,
}: ToxicityBannerProps) {
  return (
    <div
      role="alert"
      style={{
        padding: '10px 12px',
        margin: '0 16px 12px',
        borderRadius: '6px',
        backgroundColor: 'rgba(156, 58, 100, 0.15)',
        border: '1px solid rgba(156, 58, 100, 0.35)',
        color: '#ffffff',
        fontSize: '12px',
        lineHeight: '1.4',
      }}
    >
      {message}
    </div>
  );
}
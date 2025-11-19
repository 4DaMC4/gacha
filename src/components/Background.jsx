// src/components/Background.jsx
import React from "react";

export default function Background() {
  return (
    <div className="video-wrap" aria-hidden>
      <video
        className="video-cover"
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
      >
        <source src="/assets/background/bg.mp4" type="video/mp4" />
        Your browser does not support the video tag.
      </video>
      {/* decorative overlays if needed */}
      <div style={{position:'absolute', inset:0}} aria-hidden />
    </div>
  );
}

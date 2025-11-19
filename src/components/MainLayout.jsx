// src/components/MainLayout.jsx
import React from "react";
import Background from "./Background";
import GachaMachine from "./GachaMachine";
import RightPanel from "./RightPanel";

export default function MainLayout() {
  return (
    <div className="app-container main-grid">
      <div className="left-panel">
        <Background />
        <div className="center-overlay">
          <GachaMachine />
        </div>
      </div>

      <aside className="right-panel">
        <RightPanel />
      </aside>
    </div>
  );
}

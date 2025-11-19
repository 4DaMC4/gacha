// src/components/RightPanel.jsx
import React from "react";
import { useWallet } from '@suiet/wallet-kit';
import WalletConnect from "./WalletConnect";

export default function RightPanel() {
  const { connected, account } = useWallet();

  return (
    <div>
      <h3 style={{ marginTop: 0, marginBottom: 16 }}>Wallet</h3>
      <WalletConnect />
      
      {connected && account && (
        <div style={{ 
          marginTop: 12, 
          padding: '12px',
          background: 'rgba(102, 126, 234, 0.1)',
          borderRadius: '8px',
          border: '1px solid rgba(102, 126, 234, 0.3)',
          fontSize: '0.85rem'
        }}>
          <div style={{ color: '#4fc3f7', fontWeight: '600', marginBottom: 4 }}>
            ✓ Wallet Connected
          </div>
          <div style={{ opacity: 0.8 }}>
            Ready to play gacha!
          </div>
        </div>
      )}

      <h3 style={{ marginTop: 24 }}>Info</h3>
      <ul className="small" style={{ paddingLeft: 20 }}>
        <li>Gacha ini demo Web3 integration.</li>
        <li>Connect wallet Anda untuk mulai bermain.</li>
        <li><strong>⚠️ Demo Mode:</strong> Transaksi menggunakan address demo. Untuk production, ganti dengan contract address Anda.</li>
        <li>Cost: 0.001 SUI per gacha (real transaction).</li>
        <li>NFT diambil dari folder public/assets/nft_character.</li>
        <li>Probabilitas: 30% zonk, 30% 0.001 SUI, 30% 0.002 SUI, 10% NFT.</li>
      </ul>
    </div>
  );
}

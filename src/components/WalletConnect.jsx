// src/components/WalletConnect.jsx
import React from "react";
import { ConnectButton, useWallet } from '@suiet/wallet-kit';

export default function WalletConnect() {
  const { connected, account, disconnect } = useWallet();

  // Format address untuk display (0x1234...5678)
  const formatAddress = (addr) => {
    if (!addr) return '';
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  return (
    <div style={{ marginBottom: 16 }}>
      {connected && account ? (
        <div>
          <div style={{ 
            fontFamily: 'monospace', 
            fontSize: '0.9rem',
            marginBottom: 8,
            padding: '8px 12px',
            background: 'rgba(255,255,255,0.05)',
            borderRadius: '8px',
            border: '1px solid rgba(255,255,255,0.1)'
          }}>
            {formatAddress(account.address)}
          </div>
          <button 
            onClick={disconnect}
            style={{
              width: '100%',
              padding: '8px 16px',
              borderRadius: '8px',
              border: 'none',
              background: 'linear-gradient(#444, #222)',
              color: '#fff',
              cursor: 'pointer',
              fontWeight: '600',
              fontSize: '0.9rem'
            }}
          >
            Disconnect
          </button>
        </div>
      ) : (
        <ConnectButton
          style={{
            width: '100%',
            padding: '10px 16px',
            borderRadius: '8px',
            border: 'none',
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: '#fff',
            cursor: 'pointer',
            fontWeight: '700',
            fontSize: '0.95rem',
            boxShadow: '0 4px 12px rgba(102, 126, 234, 0.4)',
            transition: 'all 0.3s ease'
          }}
        >
          Connect Wallet
        </ConnectButton>
      )}
    </div>
  );
}

import React, { useRef, useState, useMemo, useEffect } from "react";
import { useWallet } from '@suiet/wallet-kit';
import { Transaction } from '@mysten/sui/transactions';

/**
 * GachaMachine.jsx (JS-driven wheel)
 *
 * Requirements:
 * - Put assets under public/assets/oth and public/assets/nft_character
 * - Update nftFiles array if you add/remove images
 */

/* CONFIG */
const suiFile = "/assets/oth/suicoin.png";
const zonkFile = "/assets/oth/zonk.jpeg";

// WAJIB SAMA DENGAN CSS
const CARD_WIDTH = 108; 
const GAP = 15;
const ITEM_FULL_WIDTH = CARD_WIDTH + GAP;

/* BLOCKCHAIN CONFIG */
// ⚠️ DEMO MODE: Change this to your contract address for production
const GACHA_RECIPIENT = "0x0000000000000000000000000000000000000000000000000000000000000000";
const GACHA_COST = 1000000; // 0.001 SUI in MIST (1 SUI = 1,000,000,000 MIST)
const USE_REAL_TRANSACTION = true; // Set to false for testing without transactions

/* probabilities (sum should be ~1.0) */
const PROBS = {
  zonk: 0.30,
  sui001: 0.30,
  sui002: 0.30,
  nft: 0.10,
};

const WHEEL_SIZE = 25;

/* NFT list (update to match your metadata) */
const nftFiles = [
  "pixellab--Full-body-view-of-a-necromanc-1763500330038.png",
  "pixellab-Full-body-view-of-a-dark-elf-r-1763490287166.png",
  "pixellab-Full-body-view-of-a-fire-mage--1763500274804.png",
  "pixellab-Full-body-view-of-a-heavy-armo-1763500207855.png",
  "pixellab-Full-body-view-of-a-hooded-rog-1763500367728.png",
  "pixellab-Full-body-view-of-a-human-knig-1763500026161.png",
  "pixellab-Full-body-view-of-a-masked-ass-1763500411760.png",
  "pixellab-Full-body-view-of-a-stealth-sc-1763500442425.png",
  "pixellab-Full-body-view-of-a-young-swor-1763500135755.png",
  "pixellab-Full-body-view-of-an-arcane-wi-1763500306473.png",
  "pixellab-Full-body-view-of-an-elven-war-1763488160364.png",
  "pixellab-Full-body-view-of-an-elven-war-1763489279193.png",
].map((f) => "/assets/nft_character/" + f);

/* helpers */
function weightedChoice(items) {
  const sum = items.reduce((s, it) => s + it.weight, 0);
  let r = Math.random() * sum;
  for (const it of items) {
    if (r < it.weight) return it;
    r -= it.weight;
  }
  return items[items.length - 1];
}

/* build wheel visual array according to PROBS and WHEEL_SIZE */
function buildWheel() {
  const counts = {
    zonk: Math.round(PROBS.zonk * WHEEL_SIZE),
    sui001: Math.round(PROBS.sui001 * WHEEL_SIZE),
    sui002: Math.round(PROBS.sui002 * WHEEL_SIZE),
  };
  const used = counts.zonk + counts.sui001 + counts.sui002;
  const nftCount = Math.max(1, WHEEL_SIZE - used);

  const arr = [];
  for (let i = 0; i < counts.zonk; i++) arr.push({ type: "zonk", file: zonkFile, label: "Zonk!" });
  for (let i = 0; i < counts.sui001; i++) arr.push({ type: "sui", file: suiFile, label: "0.001 SUI" });
  for (let i = 0; i < counts.sui002; i++) arr.push({ type: "sui", file: suiFile, label: "0.002 SUI" });
  
  // Isi slot NFT awal dengan random
  for (let i = 0; i < nftCount; i++) {
    const nf = nftFiles[Math.floor(Math.random() * nftFiles.length)];
    arr.push({ type: "nft", file: nf, label: "NFT" });
  }
  
  // Shuffle wheel awal
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/* easing (smooth start/fast/slow) */
function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export default function GachaMachine() {
  const slotRef = useRef(null);
  const tickerRef = useRef(null);
  const rafRef = useRef(null);

  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [txStatus, setTxStatus] = useState(""); // "processing", "success", "error"
  const [errorMsg, setErrorMsg] = useState("");

  // Wallet integration
  const { connected, account, signAndExecuteTransaction } = useWallet();

  // State Wheel sekarang bisa berubah (Mutable) agar kita bisa inject hasil
  const [wheel, setWheel] = useState(() => buildWheel());

  // LongWheel selalu mengikuti state 'wheel'
  const longWheel = useMemo(() => {
    return Array(50).fill(wheel).flat();
  }, [wheel]);

  /**
   * LOGIC REVISI: 
   * Ambil dari GLOBAL list, bukan dari wheel saat ini.
   * Ini menjamin semua NFT punya peluang sama (1/12).
   */
  function pickFinalGlobal() {
    const items = [
      { key: "zonk", weight: PROBS.zonk },
      { key: "0.001", weight: PROBS.sui001 },
      { key: "0.002", weight: PROBS.sui002 },
      { key: "nft", weight: PROBS.nft },
    ];
    const picked = weightedChoice(items);

    if (picked.key === "nft") {
      // MURNI RANDOM dari total koleksi
      const nf = nftFiles[Math.floor(Math.random() * nftFiles.length)];
      return { type: "nft", file: nf, label: "NFT Rare" };
    }
    if (picked.key === "zonk") return { type: "zonk", file: zonkFile, label: "Zonk!" };
    if (picked.key === "0.001") return { type: "sui", file: suiFile, label: "0.001 SUI" };
    return { type: "sui", file: suiFile, label: "0.002 SUI" };
  }

  // main spinner: JS animation controlling transform
  async function handleGacha() {
    if (spinning) return;
    
    // Check wallet connection
    if (!connected || !account) {
      setErrorMsg("Please connect your wallet first!");
      setTimeout(() => setErrorMsg(""), 3000);
      return;
    }

    setResult(null);
    setErrorMsg("");

    // If real transactions are enabled, process transaction first
    if (USE_REAL_TRANSACTION) {
      setTxStatus("processing");

      try {
        // Create transaction - send GACHA_COST SUI
        const tx = new Transaction();
        
        const [coin] = tx.splitCoins(tx.gas, [GACHA_COST]);
        tx.transferObjects([coin], GACHA_RECIPIENT);

        // Execute transaction
        const res = await signAndExecuteTransaction({
          transaction: tx,
          options: {
            showEffects: true,
          },
        });

        console.log("Transaction successful:", res);
        console.log("Transaction digest:", res.digest);
        setTxStatus("success");
        
        // Start the gacha animation after successful transaction
        setSpinning(true);
        startGachaAnimation();

      } catch (error) {
        console.error("Transaction failed:", error);
        setTxStatus("error");
        setErrorMsg(error.message || "Transaction failed. Please try again.");
        setTimeout(() => {
          setTxStatus("");
          setErrorMsg("");
        }, 5000);
      }
    } else {
      // Demo mode - skip transaction
      setSpinning(true);
      startGachaAnimation();
    }
  }

  // Separate function for gacha animation
  function startGachaAnimation() {
    // 1. Tentukan hasil (Random Murni)
    const final = pickFinalGlobal();
    
    // 2. Cek apakah hasil ini ada di wheel visual saat ini?
    let activeWheel = [...wheel]; // Copy wheel
    let matchIndices = [];
    
    // Cek exact match (gambar sama)
    activeWheel.forEach((w, i) => {
      if (w.file === final.file) matchIndices.push(i);
    });

    // JIKA TIDAK ADA GAMBAR YANG COCOK DI RODA:
    // Kita harus "Swap" salah satu slot NFT yang ada menjadi gambar hasil kemenangan.
    if (matchIndices.length === 0) {
      // Cari slot mana saja yang bertipe sama (misal slot NFT lama)
      const candidateIndices = [];
      activeWheel.forEach((w, i) => {
        if (w.type === final.type) candidateIndices.push(i);
      });

      if (candidateIndices.length > 0) {
        // Pilih satu korban slot secara acak
        const victimIndex = candidateIndices[Math.floor(Math.random() * candidateIndices.length)];
        
        // UPDATE wheel dengan gambar baru
        activeWheel[victimIndex] = final;
        
        // Update state React agar visual berubah
        setWheel(activeWheel);
        
        // Jadikan ini target kita
        matchIndices.push(victimIndex);
      } else {
        // Fallback darurat (jika wheel anehnya tidak punya slot tipe itu sama sekali)
        matchIndices.push(0);
      }
    }

    // Pilih target index untuk animasi
    const chosenIndexInSingleWheel = matchIndices[Math.floor(Math.random() * matchIndices.length)];

    // --- START ANIMASI ---
    const tickerEl = tickerRef.current;
    const slotEl = slotRef.current;
    
    if (!tickerEl || !slotEl) {
      setTimeout(() => {
        setResult(final);
        setHistory((h) => [final, ...h].slice(0, 10));
        setSpinning(false);
        setTxStatus("");
      }, 800);
      return;
    }

    const containerW = slotEl.getBoundingClientRect().width;
    const centerOffset = (containerW / 2) - (CARD_WIDTH / 2);
    const targetLoopIndex = 25; 
    
    // Gunakan activeWheel.length
    const targetIndexGlobal = (targetLoopIndex * activeWheel.length) + chosenIndexInSingleWheel;

    const style = window.getComputedStyle(tickerEl);
    const matrix = new DOMMatrixReadOnly(style.transform);
    const startTranslate = matrix.m41 || 0;
    const targetTranslate = -(targetIndexGlobal * ITEM_FULL_WIDTH) + centerOffset;

    const distance = targetTranslate - startTranslate;
    const duration = 3500;
    const startTime = performance.now();

    if (rafRef.current) cancelAnimationFrame(rafRef.current);

    function step(now) {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = easeInOutCubic(t);
      const current = startTranslate + (distance * eased);
      tickerEl.style.transform = `translateX(${current}px)`;

      if (t < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        // RESET POSISI (Silent)
        const resetLoopIndex = 5;
        const resetIndexGlobal = (resetLoopIndex * activeWheel.length) + chosenIndexInSingleWheel;
        const resetTranslate = -(resetIndexGlobal * ITEM_FULL_WIDTH) + centerOffset;

        tickerEl.style.transition = "none";
        tickerEl.style.transform = `translateX(${resetTranslate}px)`;

        setTimeout(() => {
          setResult(final);
          setHistory((h) => [final, ...h].slice(0, 10));
          setSpinning(false);
          setTxStatus("");
          tickerEl.style.transition = "";
        }, 50);
      }
    }

    rafRef.current = requestAnimationFrame(step);
  }

  // Function to download/claim image
  const handleClaim = async () => {
    if (!result) return;

    try {
      // Fetch the image
      const response = await fetch(result.file);
      const blob = await response.blob();
      
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      
      // Generate filename based on result
      const filename = result.type === 'nft' 
        ? `gacha-nft-${Date.now()}.png`
        : result.type === 'zonk'
          ? `gacha-zonk-${Date.now()}.jpeg`
          : `gacha-sui-${Date.now()}.png`;
      
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      
      // Cleanup
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      // Optional: Show success message
      console.log('Image claimed successfully!');
    } catch (error) {
      console.error('Failed to claim image:', error);
    }
  };

  // cleanup RAF on unmount
  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <div className="gacha-box" style={{ position: "relative" }}>
      <h2>Web3 Gacha</h2>
      <div className="small">1 gacha = 0.001 SUI</div>

      {/* Transaction Status */}
      {txStatus === "processing" && (
        <div style={{
          marginTop: 12,
          padding: '8px 12px',
          background: 'rgba(255, 193, 7, 0.2)',
          border: '1px solid rgba(255, 193, 7, 0.5)',
          borderRadius: '8px',
          fontSize: '0.85rem',
          color: '#ffc107'
        }}>
          ⏳ Processing transaction...
        </div>
      )}
      
      {txStatus === "success" && !spinning && (
        <div style={{
          marginTop: 12,
          padding: '8px 12px',
          background: 'rgba(76, 175, 80, 0.2)',
          border: '1px solid rgba(76, 175, 80, 0.5)',
          borderRadius: '8px',
          fontSize: '0.85rem',
          color: '#4caf50'
        }}>
          ✓ Transaction successful!
        </div>
      )}

      {errorMsg && (
        <div style={{
          marginTop: 12,
          padding: '8px 12px',
          background: 'rgba(244, 67, 54, 0.2)',
          border: '1px solid rgba(244, 67, 54, 0.5)',
          borderRadius: '8px',
          fontSize: '0.85rem',
          color: '#f44336'
        }}>
          ⚠ {errorMsg}
        </div>
      )}

      <div style={{ marginTop: 18 }}>
        <button
          className="gacha-button"
          onClick={handleGacha}
          disabled={spinning || txStatus === "processing" || !connected}
          aria-busy={spinning}
          style={{
            opacity: (!connected || spinning || txStatus === "processing") ? 0.5 : 1,
            cursor: (!connected || spinning || txStatus === "processing") ? 'not-allowed' : 'pointer'
          }}
        >
          {!connected ? "Connect Wallet First" : 
           txStatus === "processing" ? "Processing..." :
           spinning ? "Spinning…" : "GACHA (0.001 SUI)"}
        </button>
      </div>

      <div className="slot" ref={slotRef}>
        <div className="pointer" />
        
        <div
          className="ticker-long"
          ref={tickerRef}
          style={{ transform: `translateX(-${5 * wheel.length * ITEM_FULL_WIDTH}px)` }}
        >
          {longWheel.map((it, idx) => (
            <div 
              key={idx} 
              className="tick-item"
              style={{ 
                width: `${CARD_WIDTH}px`, 
                minWidth: `${CARD_WIDTH}px`,
                flexShrink: 0 
              }}
            >
              <img
                src={it.file}
                alt={it.label}
                onError={(e) => {
                  e.currentTarget.classList.add("broken");
                }}
              />
            </div>
          ))}
        </div>
      </div>

      <div style={{ minHeight: 200 }}>
        {result ? (
          <div className="text-center reveal" style={{ marginTop: 8 }}>
            <img
              className="nft-img"
              src={result.file}
              alt={result.label}
            />
            <div className="result-name">{result.label}</div>
            
            {/* Claim/Download Button */}
            <button
              onClick={handleClaim}
              className="claim-button"
              style={{
                marginTop: 16,
                padding: '10px 24px',
                borderRadius: '8px',
                border: 'none',
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                color: '#fff',
                cursor: 'pointer',
                fontWeight: '700',
                fontSize: '0.95rem',
                boxShadow: '0 4px 12px rgba(102, 126, 234, 0.4)',
                transition: 'all 0.3s ease',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 6px 16px rgba(102, 126, 234, 0.6)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.4)';
              }}
            >
              <span style={{ fontSize: '1.2rem' }}>📥</span>
              <span>CLAIM REWARD</span>
            </button>
            
            <div style={{ 
              marginTop: 8, 
              fontSize: '0.8rem', 
              color: '#999',
              fontStyle: 'italic' 
            }}>
              Click to download your reward
            </div>
          </div>
        ) : (
          <div className="text-center small" style={{ marginTop: 40, opacity: 0.9 }}>
            {spinning ? "Semoga beruntung..." : "Tekan GACHA untuk mencoba"}
          </div>
        )}
      </div>

      {/* history */}
      <div className="history">
        <div style={{ marginBottom: 8, color: "#bbb" }}>History</div>
        <div>
          {history.map((h, i) => (
            <span key={i} className="item">
              <img
                src={h.file}
                style={{ width: 28, height: 28, objectFit: "cover", borderRadius: 6 }}
              />
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

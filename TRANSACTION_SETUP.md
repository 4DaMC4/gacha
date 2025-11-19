# Transaction Setup Guide

## Current Implementation

The gacha machine now performs **real blockchain transactions** when you click the gacha button.

### How It Works:

1. User clicks "GACHA" button
2. System checks if wallet is connected
3. Creates a Sui transaction to transfer 0.001 SUI
4. User approves the transaction in their wallet
5. After successful transaction, gacha animation starts
6. Result is displayed after animation completes

## Demo Mode (Current)

Currently, the app is in **demo mode** and transfers to a zero address:

```javascript
const DEMO_RECIPIENT = "0x0000000000000000000000000000000000000000000000000000000000000000";
```

**⚠️ Warning:** This address won't actually receive the funds. For production, you need to deploy a proper smart contract.

## Production Setup

### Option 1: Direct Transfer to Your Wallet

Replace the demo recipient with your own wallet address:

```javascript
// In GachaMachine.jsx
const GACHA_RECIPIENT = "0xYOUR_WALLET_ADDRESS_HERE";
```

### Option 2: Smart Contract (Recommended)

For a proper gacha system, you should:

1. **Deploy a Sui Move Smart Contract** that:
   - Accepts payment (0.001 SUI)
   - Stores gacha logic on-chain
   - Randomly determines rewards
   - Mints/transfers NFTs to winner
   - Handles reward distribution

2. **Update the transaction code** to call your contract:

```javascript
// Example contract call
const tx = new Transaction();
tx.moveCall({
  target: `${PACKAGE_ID}::gacha::play`,
  arguments: [
    tx.object(GACHA_POOL_OBJECT),
    tx.pure.u64(1), // number of plays
  ],
});
```

## Testing

### Testnet Testing:

1. Switch wallet to **Sui Testnet**
2. Get test SUI from faucet: https://discord.gg/sui (use `/faucet` command)
3. Test transactions without spending real SUI
4. Check transactions on Sui Explorer (Testnet): https://suiscan.xyz/testnet

### Mainnet Deployment:

1. Deploy your contract to Sui Mainnet
2. Update `GACHA_RECIPIENT` or contract address
3. Test with small amounts first
4. Monitor transactions

## Transaction Details

- **Cost per gacha:** 0.001 SUI (1,000,000 MIST)
- **Gas fees:** Additional ~0.0001-0.001 SUI for transaction execution
- **Total cost:** ~0.0011-0.002 SUI per gacha

## Security Considerations

1. **Never hardcode private keys** in your code
2. **Validate transactions** on the smart contract side
3. **Use proper access controls** for admin functions
4. **Test thoroughly** on testnet before mainnet
5. **Audit your smart contract** before production deployment

## Useful Resources

- Sui Developer Docs: https://docs.sui.io/
- Sui Move by Example: https://examples.sui.io/
- Sui TypeScript SDK: https://sdk.mystenlabs.com/typescript
- Suiet Wallet Kit: https://kit.suiet.app/

## Need Help?

- Sui Discord: https://discord.gg/sui
- Sui Forum: https://forums.sui.io/
- Suiet Support: https://suiet.app/

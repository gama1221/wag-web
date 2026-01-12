// Client-side encryption utilities for secret chats
// Note: In production, use Web Crypto API or a proper crypto library

/**
 * Generate a shared encryption key for a conversation
 * In production, use proper key exchange (e.g., Diffie-Hellman)
 */
export function generateSharedKey(user1, user2) {
  // Simple deterministic key for demo (in production, use proper key exchange)
  const combined = user1 < user2 ? user1 + user2 : user2 + user1;
  return btoa(combined).substring(0, 32); // Simple base64 encoding, truncated to 32 chars
}

/**
 * Encrypt message content (simplified - in production use Web Crypto API)
 */
export async function encryptMessage(message, key) {
  try {
    // For demo: simple XOR encryption (NOT secure for production!)
    // In production, use Web Crypto API with AES-GCM
    const keyBytes = new TextEncoder().encode(key.padEnd(32, '0'));
    const messageBytes = new TextEncoder().encode(message);
    const encrypted = new Uint8Array(messageBytes.length);
    
    for (let i = 0; i < messageBytes.length; i++) {
      encrypted[i] = messageBytes[i] ^ keyBytes[i % keyBytes.length];
    }
    
    // Convert to base64 for storage
    const binaryString = String.fromCharCode(...encrypted);
    return btoa(binaryString);
  } catch (error) {
    console.error('Encryption error:', error);
    return message; // Fallback to plain text
  }
}

/**
 * Decrypt message content
 */
export async function decryptMessage(encryptedMessage, key) {
  try {
    // For demo: simple XOR decryption
    const encryptedBytes = new Uint8Array(
      atob(encryptedMessage).split('').map(c => c.charCodeAt(0))
    );
    const keyBytes = new TextEncoder().encode(key.padEnd(32, '0'));
    const decrypted = new Uint8Array(encryptedBytes.length);
    
    for (let i = 0; i < encryptedBytes.length; i++) {
      decrypted[i] = encryptedBytes[i] ^ keyBytes[i % keyBytes.length];
    }
    
    return new TextDecoder().decode(decrypted);
  } catch (error) {
    console.error('Decryption error:', error);
    return encryptedMessage; // Return as-is if decryption fails
  }
}

/**
 * Get or create encryption key for a conversation
 */
export function getConversationKey(username, contactUsername) {
  const keyName = `secret_key_${username}_${contactUsername}`;
  let key = localStorage.getItem(keyName);
  
  if (!key) {
    key = generateSharedKey(username, contactUsername);
    localStorage.setItem(keyName, key);
  }
  
  return key;
}


/* ==========================================================================
   Client-Side End-to-End Encryption (PBKDF2-SHA256 + AES-256-GCM)
   Zero-dependency Web Crypto API implementation
   ========================================================================== */

(function (global) {
  'use strict';

  const LWD = (global.LWD = global.LWD || {});
  const PBKDF2_ITERATIONS = 210000;
  const ENVELOPE_VERSION = 1;

  function isSupported() {
    return Boolean(global.crypto && global.crypto.subtle && global.TextEncoder && global.TextDecoder);
  }

  function bytesToBase64(bytes) {
    var binary = '';
    var chunk = 0x8000;
    for (var i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
  }

  function base64ToBytes(b64) {
    var binary = atob(b64);
    var len = binary.length;
    var bytes = new Uint8Array(len);
    for (var i = 0; i < len; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  function isEncryptedEnvelope(obj) {
    return Boolean(
      obj &&
      typeof obj === 'object' &&
      obj.encrypted === true &&
      obj.alg === 'AES-GCM' &&
      typeof obj.salt === 'string' &&
      typeof obj.iv === 'string' &&
      typeof obj.ciphertext === 'string'
    );
  }

  async function deriveAesKey(passphrase, saltBytes, iterations) {
    var enc = new TextEncoder();
    var keyMaterial = await global.crypto.subtle.importKey(
      'raw',
      enc.encode(passphrase),
      { name: 'PBKDF2' },
      false,
      ['deriveKey']
    );
    return global.crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: saltBytes,
        iterations: iterations || PBKDF2_ITERATIONS,
        hash: 'SHA-256'
      },
      keyMaterial,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }

  async function encryptJson(payload, passphrase) {
    if (!isSupported()) {
      throw new Error('目前環境不支援 Web Crypto API（請使用 HTTPS 或 localhost 開啟網站）。');
    }
    if (!passphrase || !String(passphrase).trim()) {
      throw new Error('請先設定端對端加密密碼');
    }

    var salt = new Uint8Array(16);
    var iv = new Uint8Array(12);
    global.crypto.getRandomValues(salt);
    global.crypto.getRandomValues(iv);

    var key = await deriveAesKey(String(passphrase), salt, PBKDF2_ITERATIONS);
    var plainBytes = new TextEncoder().encode(JSON.stringify(payload));
    var cipherBuffer = await global.crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: iv },
      key,
      plainBytes
    );

    return {
      encrypted: true,
      version: ENVELOPE_VERSION,
      app: 'life-work-dashboard',
      alg: 'AES-GCM',
      kdf: 'PBKDF2-SHA256',
      iterations: PBKDF2_ITERATIONS,
      salt: bytesToBase64(salt),
      iv: bytesToBase64(iv),
      ciphertext: bytesToBase64(new Uint8Array(cipherBuffer)),
      updatedAt: (payload && payload.updatedAt) || new Date().toISOString()
    };
  }

  async function decryptJson(envelope, passphrase) {
    if (!isSupported()) {
      throw new Error('目前環境不支援 Web Crypto API（請使用 HTTPS 或 localhost 開啟網站）。');
    }
    if (!isEncryptedEnvelope(envelope)) {
      throw new Error('加密檔案格式無效');
    }
    if (!passphrase || !String(passphrase).trim()) {
      var needErr = new Error('此備份已啟用端對端加密，請輸入備份密碼以解密。');
      needErr.code = 'NEEDS_PASSPHRASE';
      throw needErr;
    }

    try {
      var salt = base64ToBytes(envelope.salt);
      var iv = base64ToBytes(envelope.iv);
      var cipherBytes = base64ToBytes(envelope.ciphertext);
      var iterations = typeof envelope.iterations === 'number' && envelope.iterations >= 10000
        ? envelope.iterations
        : PBKDF2_ITERATIONS;

      var key = await deriveAesKey(String(passphrase), salt, iterations);
      var plainBuffer = await global.crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: iv },
        key,
        cipherBytes
      );
      var jsonStr = new TextDecoder().decode(plainBuffer);
      return JSON.parse(jsonStr);
    } catch (err) {
      var decErr = new Error('解密失敗：備份密碼不正確或密文內容已損毀。');
      decErr.code = 'DECRYPT_FAILED';
      throw decErr;
    }
  }

  LWD.crypto = {
    isSupported: isSupported,
    isEncryptedEnvelope: isEncryptedEnvelope,
    encryptJson: encryptJson,
    decryptJson: decryptJson
  };
})(window);

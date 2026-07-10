/* ============================================================
   MC Dev v2 — Client-side Content Scanner  (content-scanner.js)

   Self-contained, zero dependencies (loads BEFORE mcdev-core.js
   on the onboarding wizard pages). Validates uploaded files
   beyond simple extension/MIME checks — sniffs real magic bytes
   so a renamed/disguised file can't slip past a naive
   `accept="image/*"` + `file.type` check.

   Structured so a future product/plugin wizard can extend this
   with archive scanning (JSZip is already loaded alongside this
   file on the onboarding pages) without restructuring the module.
   ============================================================ */
(function () {
  'use strict';

  // ── Magic-byte signatures ──
  var SIGNATURES = {
    png:  [0x89, 0x50, 0x4E, 0x47],
    jpeg: [0xFF, 0xD8, 0xFF],
    // WebP: 'RIFF' .... 'WEBP' — checked separately below (bytes 8-11)
  };

  function bytesMatch(bytes, sig, offset) {
    offset = offset || 0;
    for (var i = 0; i < sig.length; i++) {
      if (bytes[offset + i] !== sig[i]) return false;
    }
    return true;
  }

  function sniffImageFormat(bytes) {
    if (bytesMatch(bytes, SIGNATURES.png)) return 'png';
    if (bytesMatch(bytes, SIGNATURES.jpeg)) return 'jpeg';
    if (bytes.length >= 12 &&
        bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 && // 'RIFF'
        bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) { // 'WEBP'
      return 'webp';
    }
    return null;
  }

  function readHeaderBytes(file, numBytes) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function (e) {
        resolve(new Uint8Array(e.target.result));
      };
      reader.onerror = function () {
        reject(new Error('Could not read file'));
      };
      reader.readAsArrayBuffer(file.slice(0, numBytes));
    });
  }

  function decodeImage(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var width = img.naturalWidth;
        var height = img.naturalHeight;
        URL.revokeObjectURL(url);
        if (!width || !height) {
          reject(new Error('Image failed to decode (0x0 dimensions)'));
          return;
        }
        resolve({ width: width, height: height });
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error('Image failed to decode — file may be corrupt or not a real image'));
      };
      img.src = url;
    });
  }

  /**
   * Validates that `file` is a genuine image: real magic bytes matching
   * one of png/jpeg/webp (not just a spoofed extension/MIME), plus a
   * successful decode with non-zero dimensions.
   *
   * @param {File} file
   * @param {Object} [opts]
   * @param {number} [opts.maxSize] - bytes, rejected if exceeded
   * @param {string[]} [opts.formats] - allowed formats, default ['png','jpeg','webp']
   * @returns {Promise<{valid:boolean, error?:string, width?:number, height?:number, format?:string}>}
   */
  function validateImage(file, opts) {
    opts = opts || {};
    var maxSize = opts.maxSize || 5 * 1024 * 1024;
    var allowedFormats = opts.formats || ['png', 'jpeg', 'webp'];

    if (!file) return Promise.resolve({ valid: false, error: 'No file provided' });
    if (file.size > maxSize) {
      return Promise.resolve({
        valid: false,
        error: 'File too large (max ' + Math.round(maxSize / (1024 * 1024)) + 'MB)'
      });
    }

    return readHeaderBytes(file, 16).then(function (bytes) {
      var format = sniffImageFormat(bytes);
      if (!format || allowedFormats.indexOf(format) === -1) {
        return { valid: false, error: 'File is not a valid ' + allowedFormats.join('/') + ' image' };
      }
      return decodeImage(file).then(function (dims) {
        return { valid: true, width: dims.width, height: dims.height, format: format };
      }).catch(function (err) {
        return { valid: false, error: err.message };
      });
    }).catch(function (err) {
      return { valid: false, error: err.message || 'Could not read file' };
    });
  }

  // Placeholder extension point for future archive scanning (product/plugin
  // wizard will upload .jar/.zip files — JSZip is already loaded wherever
  // this script is). Not exercised by the service wizard, which only
  // uploads images — intentionally left unimplemented until that wizard
  // exists, to avoid building dead code paths.
  function validateArchive() {
    return Promise.resolve({ valid: false, error: 'Archive scanning not yet implemented' });
  }

  window.ContentScanner = {
    validateImage: validateImage,
    validateArchive: validateArchive
  };

})();

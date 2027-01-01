/**
 * UTAKAH media helper — client-side image optimisation and upload dedupe.
 * Exposed as window.UtakahMedia. No Firebase imports: callers pass a Storage
 * prefix and the helper uses window.storage at call time.
 */
(function () {
  'use strict';

  var PRESETS = {
    profile:    { maxWidth: 512,  maxHeight: 512,  quality: 0.85, maxInputBytes: 25 * 1024 * 1024 },
    service:    { maxWidth: 1200, maxHeight: 800,  quality: 0.82, maxInputBytes: 30 * 1024 * 1024 },
    gallery:    { maxWidth: 1600, maxHeight: 1600, quality: 0.82, maxInputBytes: 30 * 1024 * 1024 },
    attachment: { maxWidth: 1600, maxHeight: 1600, quality: 0.80, maxInputBytes: 30 * 1024 * 1024 }
  };

  function extFor(type) {
    if (type === 'image/webp') return 'webp';
    if (type === 'image/png') return 'png';
    return 'jpg';
  }

  function loadBitmap(file) {
    if (typeof createImageBitmap === 'function') {
      return createImageBitmap(file).catch(function () { return loadImageElement(file); });
    }
    return loadImageElement(file);
  }

  function loadImageElement(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('This image could not be read. Try a JPG, PNG or WebP file.')); };
      img.src = url;
    });
  }

  function canvasToBlob(canvas, type, quality) {
    return new Promise(function (resolve) {
      if (!canvas.toBlob) { resolve(null); return; }
      canvas.toBlob(function (blob) { resolve(blob); }, type, quality);
    });
  }

  function sha256(blob) {
    if (!(window.crypto && crypto.subtle && crypto.subtle.digest)) {
      return Promise.resolve('local' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10));
    }
    return blob.arrayBuffer().then(function (buf) {
      return crypto.subtle.digest('SHA-256', buf);
    }).then(function (ab) {
      return Array.from(new Uint8Array(ab)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
    });
  }

  function prepare(file, preset) {
    preset = preset || PRESETS.attachment;
    if (!file) return Promise.reject(new Error('No file selected.'));
    if (!/^image\//.test(file.type || '')) return Promise.reject(new Error('Only image files are supported.'));
    if (file.size > (preset.maxInputBytes || PRESETS.attachment.maxInputBytes)) {
      return Promise.reject(new Error('Image is too large. Please choose a file under ' + Math.round((preset.maxInputBytes || 0) / (1024 * 1024)) + ' MB.'));
    }

    return loadBitmap(file).then(function (source) {
      var sw = source.width || source.naturalWidth;
      var sh = source.height || source.naturalHeight;
      if (!sw || !sh) throw new Error('This image has invalid dimensions.');

      var scale = Math.min(1, preset.maxWidth / sw, preset.maxHeight / sh);
      var tw = Math.max(1, Math.round(sw * scale));
      var th = Math.max(1, Math.round(sh * scale));

      if (scale === 1 && file.size <= 800 * 1024) {
        return { blob: file, contentType: file.type || 'image/jpeg', ext: extFor(file.type || 'image/jpeg'), width: sw, height: sh, originalSize: file.size, size: file.size, originalName: file.name || 'image' };
      }

      var canvas = document.createElement('canvas');
      canvas.width = tw;
      canvas.height = th;
      var ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Image optimisation is not supported in this browser.');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(source, 0, 0, tw, th);
      if (source.close) { try { source.close(); } catch (_) {} }

      return canvasToBlob(canvas, 'image/webp', preset.quality).then(function (webp) {
        if (webp && webp.type === 'image/webp') return webp;
        return canvasToBlob(canvas, 'image/jpeg', preset.quality);
      }).then(function (blob) {
        if (!blob) throw new Error('Image optimisation failed in this browser.');
        if (blob.size >= file.size && file.size <= 5 * 1024 * 1024 && file.type !== 'image/png') {
          blob = file;
        }
        return { blob: blob, contentType: blob.type || 'image/jpeg', ext: extFor(blob.type || 'image/jpeg'), width: tw, height: th, originalSize: file.size, size: blob.size, originalName: file.name || 'image' };
      });
    });
  }

  function uploadPrepared(prefix, prepared, meta) {
    var st = window.storage || (typeof firebase !== 'undefined' && firebase.storage ? firebase.storage() : null);
    if (!st) return Promise.reject(new Error('Firebase Storage is not configured.'));
    return sha256(prepared.blob).then(function (hash) {
      var path = String(prefix || '').replace(/\/+$/, '') + '/' + hash + '.' + prepared.ext;
      var ref = st.ref().child(path);
      var customMetadata = Object.assign({ optimized: 'true', originalName: String(prepared.originalName || '').slice(0, 200) }, meta || {});
      var existing = null;
      return ref.getMetadata().then(function (m) { existing = m; }, function () { return null; }).then(function () {
        if (existing) {
          return ref.getDownloadURL().then(function (url) { return { url: url, path: path, skipped: true, size: existing.size }; });
        }
        return ref.put(prepared.blob, { contentType: prepared.contentType, customMetadata: customMetadata }).then(function () {
          return ref.getDownloadURL();
        }).then(function (url) {
          return { url: url, path: path, skipped: false, size: prepared.size };
        });
      });
    });
  }

  window.UtakahMedia = { PRESETS: PRESETS, prepare: prepare, uploadPrepared: uploadPrepared };
})();


// Backwards-compatible Sorella name used by customer and admin chat pages.
window.SORELLAMedia = window.UtakahMedia;

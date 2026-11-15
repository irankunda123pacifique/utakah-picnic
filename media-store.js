(() => {
  const databaseName = 'utakah-media';
  const storeName = 'images';
  const referencePrefix = 'idb:';

  function openDatabase() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(databaseName, 1);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains(storeName)) {
          database.createObjectStore(storeName, { keyPath: 'id' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Could not open image storage.'));
    });
  }

  async function storeImage(id, file) {
    const database = await openDatabase();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(storeName, 'readwrite');
      transaction.objectStore(storeName).put({ id: String(id), file });
      transaction.oncomplete = () => {
        database.close();
        resolve(`${referencePrefix}${id}`);
      };
      transaction.onerror = () => {
        database.close();
        reject(transaction.error || new Error('Could not save this image.'));
      };
      transaction.onabort = () => {
        database.close();
        reject(transaction.error || new Error('Image storage was interrupted.'));
      };
    });
  }

  async function resolveImage(source) {
    if (typeof source !== 'string' || !source.startsWith(referencePrefix)) return source;

    const database = await openDatabase();
    return new Promise((resolve, reject) => {
      const request = database.transaction(storeName, 'readonly')
        .objectStore(storeName)
        .get(source.slice(referencePrefix.length));
      request.onsuccess = () => {
        database.close();
        if (!request.result) {
          reject(new Error('The uploaded image could not be found in this browser.'));
          return;
        }
        resolve(URL.createObjectURL(request.result.file));
      };
      request.onerror = () => {
        database.close();
        reject(request.error || new Error('Could not load this image.'));
      };
    });
  }

  async function migrateLegacyImages() {
    const gallery = JSON.parse(localStorage.getItem('utakah_custom_gallery') || '[]');
    let galleryChanged = false;

    for (const item of gallery) {
      if (typeof item.img === 'string' && item.img.startsWith('data:image/')) {
        const blob = await fetch(item.img).then(response => response.blob());
        item.img = await storeImage(item.id, blob);
        galleryChanged = true;
      }
    }

    if (galleryChanged) {
      localStorage.setItem('utakah_custom_gallery', JSON.stringify(gallery));
    }

    for (const key of ['utakah_hero_main_img', 'utakah_hero_sub_img']) {
      const imageData = localStorage.getItem(key);
      if (imageData && imageData.startsWith('data:image/')) {
        const blob = await fetch(imageData).then(response => response.blob());
        const reference = await storeImage(key, blob);
        localStorage.setItem(key, reference);
      }
    }
  }

  window.utakahMediaStore = { storeImage, resolveImage, migrateLegacyImages };
})();

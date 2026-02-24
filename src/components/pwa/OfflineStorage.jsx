import { useState, useEffect } from 'react';

// IndexedDB for offline storage
const DB_NAME = 'FindAmOffline';
const DB_VERSION = 1;

class OfflineStorage {
  constructor() {
    this.db = null;
  }

  async init() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve(this.db);
      };

      request.onupgradeneeded = (event) => {
        const db = event.target.result;

        // Store for cached ads
        if (!db.objectStoreNames.contains('ads')) {
          const adsStore = db.createObjectStore('ads', { keyPath: 'id' });
          adsStore.createIndex('timestamp', 'timestamp', { unique: false });
          adsStore.createIndex('category', 'category', { unique: false });
        }

        // Store for saved searches
        if (!db.objectStoreNames.contains('searches')) {
          db.createObjectStore('searches', { keyPath: 'id' });
        }

        // Store for user favorites
        if (!db.objectStoreNames.contains('favorites')) {
          db.createObjectStore('favorites', { keyPath: 'id' });
        }

        // Store for pending actions to sync when online
        if (!db.objectStoreNames.contains('pendingActions')) {
          const actionsStore = db.createObjectStore('pendingActions', { keyPath: 'id', autoIncrement: true });
          actionsStore.createIndex('timestamp', 'timestamp', { unique: false });
        }
      };
    });
  }

  async saveAds(ads) {
    if (!this.db) await this.init();
    
    const transaction = this.db.transaction(['ads'], 'readwrite');
    const store = transaction.objectStore('ads');
    
    const timestamp = Date.now();
    ads.forEach(ad => {
      store.put({ ...ad, timestamp });
    });

    return new Promise((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
  }

  async getAds(limit = 50) {
    if (!this.db) await this.init();
    
    const transaction = this.db.transaction(['ads'], 'readonly');
    const store = transaction.objectStore('ads');
    const index = store.index('timestamp');
    
    return new Promise((resolve, reject) => {
      const request = index.openCursor(null, 'prev');
      const ads = [];
      
      request.onsuccess = (event) => {
        const cursor = event.target.result;
        if (cursor && ads.length < limit) {
          ads.push(cursor.value);
          cursor.continue();
        } else {
          resolve(ads);
        }
      };
      request.onerror = () => reject(request.error);
    });
  }

  async saveFavorite(ad) {
    if (!this.db) await this.init();
    
    const transaction = this.db.transaction(['favorites'], 'readwrite');
    const store = transaction.objectStore('favorites');
    store.put({ ...ad, savedAt: Date.now() });

    return new Promise((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
  }

  async getFavorites() {
    if (!this.db) await this.init();
    
    const transaction = this.db.transaction(['favorites'], 'readonly');
    const store = transaction.objectStore('favorites');
    
    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async removeFavorite(id) {
    if (!this.db) await this.init();
    
    const transaction = this.db.transaction(['favorites'], 'readwrite');
    const store = transaction.objectStore('favorites');
    store.delete(id);

    return new Promise((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
  }

  async queueAction(action) {
    if (!this.db) await this.init();
    
    const transaction = this.db.transaction(['pendingActions'], 'readwrite');
    const store = transaction.objectStore('pendingActions');
    store.add({ ...action, timestamp: Date.now() });

    return new Promise((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
  }

  async getPendingActions() {
    if (!this.db) await this.init();
    
    const transaction = this.db.transaction(['pendingActions'], 'readonly');
    const store = transaction.objectStore('pendingActions');
    
    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async removePendingAction(id) {
    if (!this.db) await this.init();
    
    const transaction = this.db.transaction(['pendingActions'], 'readwrite');
    const store = transaction.objectStore('pendingActions');
    store.delete(id);

    return new Promise((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
  }

  async clearOldCache(maxAge = 7 * 24 * 60 * 60 * 1000) { // 7 days
    if (!this.db) await this.init();
    
    const cutoff = Date.now() - maxAge;
    const transaction = this.db.transaction(['ads'], 'readwrite');
    const store = transaction.objectStore('ads');
    const index = store.index('timestamp');
    
    return new Promise((resolve, reject) => {
      const request = index.openCursor();
      
      request.onsuccess = (event) => {
        const cursor = event.target.result;
        if (cursor) {
          if (cursor.value.timestamp < cutoff) {
            cursor.delete();
          }
          cursor.continue();
        } else {
          resolve();
        }
      };
      request.onerror = () => reject(request.error);
    });
  }
}

export const offlineStorage = new OfflineStorage();

// React hook for offline storage
export function useOfflineStorage() {
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    offlineStorage.init()
      .then(() => setIsInitialized(true))
      .catch(err => console.error('Failed to init offline storage:', err));
  }, []);

  return {
    isInitialized,
    saveAds: (ads) => offlineStorage.saveAds(ads),
    getAds: (limit) => offlineStorage.getAds(limit),
    saveFavorite: (ad) => offlineStorage.saveFavorite(ad),
    getFavorites: () => offlineStorage.getFavorites(),
    removeFavorite: (id) => offlineStorage.removeFavorite(id),
    queueAction: (action) => offlineStorage.queueAction(action),
    getPendingActions: () => offlineStorage.getPendingActions(),
    removePendingAction: (id) => offlineStorage.removePendingAction(id),
    clearOldCache: () => offlineStorage.clearOldCache()
  };
}

export default offlineStorage;
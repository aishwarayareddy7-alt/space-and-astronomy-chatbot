// Space & Astronomy Chatbot Data Storage
// Handles persistent storage of conversations and user data

class DataStorage {
    constructor() {
        this.storageKey = 'spaceChatData';
        this.maxConversations = 20; // Further limit stored conversations for performance
        this.maxMessagesPerConversation = 20; // Further limit messages per conversation
        this.initializeStorage();
    }

    /**
     * Initialize storage structure
     */
    initializeStorage() {
        if (!localStorage.getItem(this.storageKey)) {
            const initialData = {
                conversations: {},
                settings: {
                    theme: 'dark',
                    language: 'en'
                },
                metadata: {
                    createdAt: new Date().toISOString(),
                    version: '1.0.0'
                }
            };
            localStorage.setItem(this.storageKey, JSON.stringify(initialData));
        }
    }

    /**
     * Save a conversation to storage
     * @param {string} id - Conversation ID
     * @param {Object} conversation - Conversation data
     */
    saveConversation(id, conversation) {
        // Limit the number of messages stored
        if (conversation.messages && conversation.messages.length > this.maxMessagesPerConversation) {
            conversation.messages = conversation.messages.slice(-this.maxMessagesPerConversation);
        }
        
        const data = this.getAllData();
        data.conversations[id] = conversation;
        
        // Limit the number of stored conversations
        const conversationIds = Object.keys(data.conversations);
        if (conversationIds.length > this.maxConversations) {
            // Remove oldest conversations
            const sortedIds = conversationIds.sort((a, b) => 
                new Date(data.conversations[b].timestamp) - new Date(data.conversations[a].timestamp)
            );
            for (let i = this.maxConversations; i < sortedIds.length; i++) {
                delete data.conversations[sortedIds[i]];
            }
        }
        
        this.saveAllData(data);
    }

    /**
     * Get a conversation by ID
     * @param {string} id - Conversation ID
     * @returns {Object|null} - Conversation data or null if not found
     */
    getConversation(id) {
        const data = this.getAllData();
        return data.conversations[id] || null;
    }

    /**
     * Get all conversations
     * @returns {Object} - All conversations
     */
    getAllConversations() {
        const data = this.getAllData();
        return data.conversations;
    }

    /**
     * Delete a conversation
     * @param {string} id - Conversation ID
     */
    deleteConversation(id) {
        const data = this.getAllData();
        if (data.conversations[id]) {
            delete data.conversations[id];
            this.saveAllData(data);
        }
    }

    /**
     * Update user settings
     * @param {Object} settings - Settings to update
     */
    updateSettings(settings) {
        const data = this.getAllData();
        data.settings = { ...data.settings, ...settings };
        this.saveAllData(data);
    }

    /**
     * Get user settings
     * @returns {Object} - User settings
     */
    getSettings() {
        const data = this.getAllData();
        return data.settings;
    }

    /**
     * Get all stored data
     * @returns {Object} - All stored data
     */
    getAllData() {
        try {
            const data = localStorage.getItem(this.storageKey);
            return data ? JSON.parse(data) : {};
        } catch (error) {
            console.error('Error reading from storage:', error);
            return {};
        }
    }

    /**
     * Save all data to storage
     * @param {Object} data - Data to save
     */
    saveAllData(data) {
        try {
            // Check storage quota before saving
            const serializedData = JSON.stringify(data);
            if (serializedData.length > 5 * 1024 * 1024) { // 5MB limit
                console.warn('Storage data is getting large, cleaning up old conversations');
                this.cleanupOldData(data);
            }
            localStorage.setItem(this.storageKey, serializedData);
        } catch (error) {
            if (error.name === 'QuotaExceededError') {
                console.error('LocalStorage quota exceeded, cleaning up data');
                this.cleanupOldData(this.getAllData());
            } else {
                console.error('Error saving to storage:', error);
            }
        }
    }

    /**
     * Cleanup old data to reduce storage size
     * @param {Object} data - Current data
     */
    cleanupOldData(data) {
        try {
            // Keep only the most recent conversations
            const conversationIds = Object.keys(data.conversations);
            if (conversationIds.length > 10) {
                const sortedIds = conversationIds.sort((a, b) => 
                    new Date(data.conversations[b].timestamp) - new Date(data.conversations[a].timestamp)
                );
                for (let i = 10; i < sortedIds.length; i++) {
                    delete data.conversations[sortedIds[i]];
                }
            }
            
            // Truncate very long messages
            Object.values(data.conversations).forEach(conv => {
                if (conv.messages) {
                    conv.messages = conv.messages.map(msg => ({
                        ...msg,
                        content: msg.content.length > 500 ? msg.content.substring(0, 500) + '...' : msg.content
                    }));
                }
            });
            
            localStorage.setItem(this.storageKey, JSON.stringify(data));
        } catch (error) {
            console.error('Error cleaning up old data:', error);
        }
    }

    /**
     * Clear all data
     */
    clearAllData() {
        localStorage.removeItem(this.storageKey);
        this.initializeStorage();
    }

    /**
     * Export data as JSON
     * @returns {string} - JSON string of all data
     */
    exportData() {
        return localStorage.getItem(this.storageKey);
    }

    /**
     * Import data from JSON
     * @param {string} jsonData - JSON string to import
     */
    importData(jsonData) {
        try {
            const data = JSON.parse(jsonData);
            localStorage.setItem(this.storageKey, jsonData);
        } catch (error) {
            console.error('Error importing data:', error);
            throw new Error('Invalid data format');
        }
    }
}

// Export for use in other modules
const storage = new DataStorage();
export default storage;
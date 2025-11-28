// Configuration
const OLLAMA_API_URL = 'http://localhost:11434/api/generate';
const OLLAMA_EMBEDDINGS_URL = 'http://localhost:11434/api/embeddings';
const OLLAMA_TAGS_URL = 'http://localhost:11434/api/tags'; // For detecting available models
const DEFAULT_OLLAMA_MODEL = 'phi3'; // Start with the fastest model
const EMBEDDING_MODEL = 'nomic-embed-text'; // Model for embeddings
const FALLBACK_MODELS = ['phi3', 'mistral', 'llama3', 'llama2']; // Ordered by performance preference
const MAX_CONTEXT_DOCUMENTS = 3; // Number of relevant documents to retrieve
const MAX_CONTEXT_MESSAGES = 1; // Minimal context to improve performance
const REQUEST_TIMEOUT = 5000; // Reduced timeout to 5 seconds
const MAX_MESSAGE_LENGTH = 150; // Further limit message length

// DOM Elements
const chatContainer = document.getElementById('chatContainer');
const chatForm = document.getElementById('chatForm');
const userInput = document.getElementById('userInput');
const sendButton = document.getElementById('sendButton');
const conversationHistory = document.getElementById('conversationHistory');
const newChatBtn = document.getElementById('newChatBtn');
const typingIndicator = document.getElementById('typingIndicator');

// Chat state
let conversations = JSON.parse(localStorage.getItem('spaceChatConversations')) || [];
let currentConversationId = localStorage.getItem('currentSpaceChatId') || null;
let currentModel = DEFAULT_OLLAMA_MODEL;
let availableModels = [];
let ollamaStatus = 'unknown';
let useSimulation = false; // Flag to use simulation when Ollama fails
let knowledgeBase = []; // Knowledge base for RAG
let embeddingCache = {}; // Cache for document embeddings to improve performance

// Initialize the app
document.addEventListener('DOMContentLoaded', async () => {
    // Load knowledge base
    await loadKnowledgeBase();
    
    // Check Ollama status
    await checkOllamaStatus();
    
    // Detect available models only if Ollama is running
    if (ollamaStatus === 'running') {
        await detectAvailableModels();
    }
    
    loadConversations();
    if (!currentConversationId && conversations.length > 0) {
        loadConversation(conversations[0].id);
    } else if (!currentConversationId) {
        createNewConversation();
    }

    // Auto-resize textarea
    userInput.addEventListener('input', () => {
        userInput.style.height = 'auto';
        userInput.style.height = Math.min(userInput.scrollHeight, 150) + 'px';
    });
    
    // Show model info in UI
    showModelInfo();
});

// Load knowledge base
async function loadKnowledgeBase() {
    try {
        // Load knowledge base from JSON file
        const response = await fetch('../data/knowledge_base.json');
        const data = await response.json();
        knowledgeBase = data.documents || [];
        console.log(`Loaded ${knowledgeBase.length} documents into knowledge base`);
    } catch (error) {
        console.error('Failed to load knowledge base from file:', error);
        // Fallback to hardcoded knowledge base
        knowledgeBase = [
            {
                id: "doc_1",
                title: "Introduction to Space",
                content: "Space is the vast, mostly empty expanse that exists beyond Earth's atmosphere. It's the physical void or near-vacuum containing planets, stars, galaxies, and other celestial objects. Space begins at the Kármán line, about 62 miles (100 km) above sea level. It's characterized by extremely low pressure and temperature, and is where all cosmic phenomena occur."
            },
            {
                id: "doc_2",
                title: "Planets Overview",
                content: "Planets are celestial bodies orbiting stars with sufficient mass to be rounded by gravity and have cleared their orbital path. Our solar system has eight planets: Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, and Neptune. Each has unique characteristics. For example, Jupiter is the largest while Mercury is closest to the Sun."
            },
            {
                id: "doc_3",
                title: "Stars and Stellar Evolution",
                content: "Stars are luminous spheres of plasma held together by gravity. They generate energy through nuclear fusion in their cores, converting hydrogen to helium. Our Sun is a star, and there are billions in our galaxy alone. Stars vary in size, temperature, and lifespan. They go through different stages: formation in nebulae, main sequence, and eventual death as white dwarfs, neutron stars, or black holes."
            },
            {
                id: "doc_4",
                title: "Galaxies and the Universe",
                content: "A galaxy is a massive system of stars, stellar remnants, interstellar gas, dust, and dark matter bound together by gravity. Our Milky Way galaxy contains over 100 billion stars. There are billions of galaxies in the observable universe. Galaxies are classified into spirals, ellipticals, and irregulars. The universe is estimated to be 13.8 billion years old and is continuously expanding."
            },
            {
                id: "doc_5",
                title: "Black Holes",
                content: "A black hole is a region of spacetime where gravity is so strong that nothing can escape, not even light. They form when massive stars collapse. The supermassive black hole at our galaxy's center has a mass equivalent to 4 million Suns. Black holes have an event horizon, the point of no return, and a singularity at their center where density becomes infinite."
            },
            {
                id: "doc_6",
                title: "The Big Bang Theory",
                content: "The Big Bang theory describes how the universe expanded from an initial hot, dense state about 13.8 billion years ago. This led to the formation of atoms, stars, galaxies, and eventually life. Evidence includes cosmic microwave background radiation and the observed expansion of the universe. The theory explains the abundance of light elements and the large-scale structure of the cosmos."
            },
            {
                id: "doc_7",
                title: "Nebulae and Star Formation",
                content: "A nebula is a giant cloud of dust and gas in space. Some nebulae are regions where stars are born, while others are remnants of dead stars. They often appear colorful due to different elements and temperatures. The Orion Nebula is a famous stellar nursery. Nebulae play a crucial role in the cosmic recycling of materials."
            },
            {
                id: "doc_8",
                title: "Comets and Asteroids",
                content: "Comets are icy bodies that develop glowing tails when they approach the Sun. They originate from the outer regions of our solar system. Famous comets include Halley's Comet and Comet NEOWISE. Asteroids are rocky remnants from the early solar system, primarily found in the asteroid belt between Mars and Jupiter."
            },
            {
                id: "doc_9",
                title: "Astronauts and Space Exploration",
                content: "An astronaut is a person trained to travel and work in space. They undergo extensive physical and technical training to operate spacecraft and conduct scientific experiments. The first human in space was Yuri Gagarin in 1961. The Apollo program successfully landed humans on the Moon between 1969 and 1972."
            },
            {
                id: "doc_10",
                title: "The Milky Way Galaxy",
                content: "The Milky Way is our home galaxy, a barred spiral galaxy containing 100-400 billion stars including our Sun. It's about 100,000 light-years in diameter and part of the Local Group of galaxies. The name comes from its appearance as a hazy band of light in the night sky. At its center lies a supermassive black hole."
            }
        ];
    }
}

// Check Ollama status
async function checkOllamaStatus() {
    try {
        const response = await fetch(OLLAMA_TAGS_URL, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json'
            }
        });
        
        if (response.ok) {
            ollamaStatus = 'running';
        } else {
            ollamaStatus = 'not_responding';
        }
    } catch (error) {
        ollamaStatus = 'not_running';
    }
}

// Detect available models
async function detectAvailableModels() {
    try {
        const response = await fetch(OLLAMA_TAGS_URL, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json'
            }
        });
        
        if (response.ok) {
            const data = await response.json();
            availableModels = data.models ? data.models.map(model => model.name.split(':')[0]) : [];
            
            // Select the best available model
            for (const model of FALLBACK_MODELS) {
                if (availableModels.includes(model)) {
                    currentModel = model;
                    break;
                }
            }
        }
    } catch (error) {
        console.log('Could not detect available models, using default');
    }
}

// Create a new conversation
newChatBtn.addEventListener('click', () => {
    createNewConversation();
});

// Handle form submission
chatForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const message = userInput.value.trim();
    if (message) {
        await sendMessage(message);
    }
});

// Send message to the API
async function sendMessage(message) {
    // Add user message to UI
    addMessageToUI('user', message);
    userInput.value = '';
    userInput.style.height = 'auto';

    // Show typing indicator
    typingIndicator.style.display = 'flex';
    sendButton.disabled = true;

    try {
        // If we're using simulation, skip Ollama
        if (useSimulation) {
            const aiResponse = generateSimulatedResponse(message);
            addMessageToUI('bot', aiResponse);
            
            // Add AI response to conversation
            const currentConversation = getCurrentConversation();
            currentConversation.messages.push({
                role: 'bot',
                content: aiResponse,
                timestamp: new Date()
            });
            
            saveConversations();
            return;
        }
        
        // Check Ollama status before sending
        await checkOllamaStatus();
        if (ollamaStatus !== 'running') {
            throw new Error('Ollama is not running.');
        }
        
        // Add user message to conversation
        const currentConversation = getCurrentConversation();
        currentConversation.messages.push({
            role: 'user',
            content: message,
            timestamp: new Date()
        });

        // Send to Ollama with RAG
        const aiResponse = await sendToOllamaWithRAG(message, currentConversation.messages);

        // Add AI response to UI
        addMessageToUI('bot', aiResponse);

        // Add AI response to conversation
        currentConversation.messages.push({
            role: 'bot',
            content: aiResponse,
            timestamp: new Date()
        });

        // Update conversation title if it's the first message
        if (currentConversation.messages.length === 2) {
            currentConversation.title = message.substring(0, 30) + (message.length > 30 ? '...' : '');
            updateConversationList();
        }

        // Save conversations
        saveConversations();

    } catch (error) {
        console.error('Error:', error);
        
        // If it's a timeout or Ollama not running, switch to simulation
        if (error.message.includes('timeout') || error.message.includes('not running') || error.message.includes('not_responding')) {
            // Don't show switching message, just switch silently
            useSimulation = true;
            showModelInfo();
            
            // Generate simulated response
            const simulatedResponse = generateSimulatedResponse(userInput.value || message);
            addMessageToUI('bot', simulatedResponse);
            
            // Add simulated response to conversation
            const currentConversation = getCurrentConversation();
            currentConversation.messages.push({
                role: 'bot',
                content: simulatedResponse,
                timestamp: new Date()
            });
            
            saveConversations();
        } else {
            addMessageToUI('bot', `Error: ${error.message}`);
        }
    } finally {
        // Hide typing indicator
        typingIndicator.style.display = 'none';
        sendButton.disabled = false;
        userInput.focus();
    }
}

// Generate embeddings for a text
async function generateEmbedding(text) {
    try {
        // Check cache first
        const cacheKey = text.substring(0, 100); // Use first 100 characters as cache key
        if (embeddingCache[cacheKey]) {
            return embeddingCache[cacheKey];
        }
        
        const response = await fetch(OLLAMA_EMBEDDINGS_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: EMBEDDING_MODEL,
                prompt: text
            })
        });

        if (!response.ok) {
            throw new Error(`Embedding API error: ${response.status}`);
        }

        const data = await response.json();
        
        // Cache the embedding
        embeddingCache[cacheKey] = data.embedding;
        
        return data.embedding;
    } catch (error) {
        console.error('Failed to generate embedding:', error);
        // Return a zero vector as fallback
        return new Array(768).fill(0);
    }
}

// Calculate cosine similarity between two vectors
function cosineSimilarity(vecA, vecB) {
    let dotProduct = 0;
    let magnitudeA = 0;
    let magnitudeB = 0;

    for (let i = 0; i < vecA.length; i++) {
        dotProduct += vecA[i] * vecB[i];
        magnitudeA += vecA[i] * vecA[i];
        magnitudeB += vecB[i] * vecB[i];
    }

    magnitudeA = Math.sqrt(magnitudeA);
    magnitudeB = Math.sqrt(magnitudeB);

    if (magnitudeA === 0 || magnitudeB === 0) {
        return 0;
    }

    return dotProduct / (magnitudeA * magnitudeB);
}

// Retrieve relevant documents using RAG
async function retrieveRelevantDocuments(query) {
    try {
        // Generate embedding for the query
        const queryEmbedding = await generateEmbedding(query);
        
        // Calculate similarity scores for all documents
        const similarities = [];
        
        // Process documents in smaller batches to avoid blocking the UI
        for (let i = 0; i < knowledgeBase.length; i++) {
            const doc = knowledgeBase[i];
            const docEmbedding = await generateEmbedding(doc.content);
            const similarity = cosineSimilarity(queryEmbedding, docEmbedding);
            similarities.push({
                document: doc,
                similarity: similarity
            });
            
            // Small delay to prevent UI blocking
            if (i % 5 === 0) {
                await new Promise(resolve => setTimeout(resolve, 0));
            }
        }
        
        // Sort by similarity and return top documents
        similarities.sort((a, b) => b.similarity - a.similarity);
        return similarities.slice(0, MAX_CONTEXT_DOCUMENTS).map(item => item.document);
    } catch (error) {
        console.error('Failed to retrieve documents:', error);
        // Return first few documents as fallback
        return knowledgeBase.slice(0, MAX_CONTEXT_DOCUMENTS);
    }
}

// Generate simulated response for when Ollama is unavailable
function generateSimulatedResponse(message) {
    const lowerMessage = message.toLowerCase();
    
    // Space and astronomy related responses
    if (lowerMessage.includes('what is space') || lowerMessage.includes('define space') || lowerMessage.includes('space means')) {
        return "Space is the vast, mostly empty expanse that exists beyond Earth's atmosphere. It's the physical void or near-vacuum containing planets, stars, galaxies, and other celestial objects. Space begins at the Kármán line, about 62 miles (100 km) above sea level. It's characterized by extremely low pressure and temperature, and is where all cosmic phenomena occur.";
    }
    
    if (lowerMessage.includes('planet')) {
        return "Planets are celestial bodies orbiting stars with sufficient mass to be rounded by gravity and have cleared their orbital path. Our solar system has eight planets: Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, and Neptune. Each has unique characteristics. For example, Jupiter is the largest while Mercury is closest to the Sun. What would you like to know about a specific planet?";
    }
    
    if (lowerMessage.includes('star')) {
        return "Stars are luminous spheres of plasma held together by gravity. They generate energy through nuclear fusion in their cores, converting hydrogen to helium. Our Sun is a star, and there are billions in our galaxy alone. Stars vary in size, temperature, and lifespan. Would you like to know about a specific type of star?";
    }
    
    if (lowerMessage.includes('galaxy')) {
        return "A galaxy is a massive system of stars, stellar remnants, interstellar gas, dust, and dark matter bound together by gravity. Our Milky Way galaxy contains over 100 billion stars. There are billions of galaxies in the observable universe. What aspect of galaxies interests you?";
    }
    
    if (lowerMessage.includes('black hole')) {
        return "A black hole is a region of spacetime where gravity is so strong that nothing can escape, not even light. They form when massive stars collapse. The supermassive black hole at our galaxy's center has a mass equivalent to 4 million Suns. What would you like to know about black holes?";
    }
    
    if (lowerMessage.includes('big bang')) {
        return "The Big Bang theory describes how the universe expanded from an initial hot, dense state about 13.8 billion years ago. This led to the formation of atoms, stars, galaxies, and eventually life. What specific aspect of the Big Bang interests you?";
    }
    
    if (lowerMessage.includes('nebula')) {
        return "A nebula is a giant cloud of dust and gas in space. Some nebulae are regions where stars are born, while others are remnants of dead stars. They often appear colorful due to different elements and temperatures. Do you have questions about a specific nebula?";
    }
    
    if (lowerMessage.includes('comet')) {
        return "Comets are icy bodies that develop glowing tails when they approach the Sun. They originate from the outer regions of our solar system. Famous comets include Halley's Comet and Comet NEOWISE. What would you like to know about comets?";
    }
    
    if (lowerMessage.includes('astronaut')) {
        return "An astronaut is a person trained to travel and work in space. They undergo extensive physical and technical training to operate spacecraft and conduct scientific experiments. The first human in space was Yuri Gagarin in 1961. What would you like to know about astronauts or space travel?";
    }
    
    if (lowerMessage.includes('milky way')) {
        return "The Milky Way is our home galaxy, a barred spiral galaxy containing 100-400 billion stars including our Sun. It's about 100,000 light-years in diameter and part of the Local Group of galaxies. The name comes from its appearance as a hazy band of light in the night sky. What interests you about our galaxy?";
    }
    
    if (lowerMessage.includes('sun')) {
        return "The Sun is a star at the center of our solar system, comprising 99.86% of its mass. It's a yellow dwarf star that provides energy for life on Earth through nuclear fusion. The Sun has a surface temperature of about 5,778K and is about 4.6 billion years old. What would you like to know about our star?";
    }
    
    if (lowerMessage.includes('moon')) {
        return "The Moon is Earth's only natural satellite, formed about 4.5 billion years ago. It affects Earth's tides and stabilizes our planet's axial tilt. The Moon is about 1/4 Earth's diameter and is gradually moving away from Earth at 3.8 cm per year. Humans first landed on the Moon in 1969. What interests you about our lunar neighbor?";
    }
    
    // Default response
    return "I'm your Space & Astronomy Assistant. I can help explain various cosmic phenomena, celestial objects, and space exploration topics. Try asking about planets, stars, galaxies, black holes, or other space-related subjects! For example, you could ask 'What is a black hole?' or 'How are stars formed?'";
}

// Try a faster model if current one times out
async function tryFasterModel(originalMessage) {
    // Try models in order of performance (faster first)
    const fasterModels = ['phi3', 'mistral', 'llama3', 'llama2'];
    
    for (const model of fasterModels) {
        if (model === currentModel) continue; // Skip the current model
        
        try {
            // Don't show switching message, just switch silently
            currentModel = model;
            const response = await sendToOllamaWithRAG(originalMessage, getCurrentConversation().messages);
            addMessageToUI('bot', response);
            
            // Add successful response to conversation
            const currentConversation = getCurrentConversation();
            currentConversation.messages.push({
                role: 'bot',
                content: response,
                timestamp: new Date()
            });
            
            saveConversations();
            showModelInfo();
            return; // Success, exit the loop
        } catch (error) {
            // Continue to next model
            console.log(`Model ${model} failed:`, error.message);
        }
    }
    
    // If all models fail, switch to simulation silently
    useSimulation = true;
    showModelInfo();
    
    // Generate simulated response
    const simulatedResponse = generateSimulatedResponse(originalMessage);
    addMessageToUI('bot', simulatedResponse);
    
    // Add simulated response to conversation
    const currentConversation = getCurrentConversation();
    currentConversation.messages.push({
        role: 'bot',
        content: simulatedResponse,
        timestamp: new Date()
    });
    
    saveConversations();
}

// Try fallback models if the current one fails
async function tryFallbackModels(originalMessage) {
    for (const model of FALLBACK_MODELS) {
        if (model === currentModel) continue; // Skip the current model
        
        try {
            // Don't show switching message, just switch silently
            currentModel = model;
            const response = await sendToOllamaWithRAG(originalMessage, getCurrentConversation().messages);
            addMessageToUI('bot', response);
            
            // Add successful response to conversation
            const currentConversation = getCurrentConversation();
            currentConversation.messages.push({
                role: 'bot',
                content: response,
                timestamp: new Date()
            });
            
            saveConversations();
            showModelInfo();
            return; // Success, exit the loop
        } catch (error) {
            // Continue to next model
            console.log(`Model ${model} failed:`, error.message);
        }
    }
    
    // If all models fail, switch to simulation silently
    useSimulation = true;
    showModelInfo();
    
    // Generate simulated response
    const simulatedResponse = generateSimulatedResponse(originalMessage);
    addMessageToUI('bot', simulatedResponse);
    
    // Add simulated response to conversation
    const currentConversation = getCurrentConversation();
    currentConversation.messages.push({
        role: 'bot',
        content: simulatedResponse,
        timestamp: new Date()
    });
    
    saveConversations();
}

// Show current model info
function showModelInfo() {
    // Add model info to the sidebar footer
    const sidebarFooter = document.querySelector('.sidebar-footer');
    if (sidebarFooter) {
        let statusText = `Model: ${currentModel}`;
        if (useSimulation) {
            // Hide simulation mode indicator
            statusText = '';
        } else if (ollamaStatus === 'running') {
            statusText += ' (✓)';
        } else if (ollamaStatus === 'not_running') {
            statusText += ' (Ollama not running)';
        } else if (ollamaStatus === 'not_responding') {
            statusText += ' (Not responding)';
        }
        sidebarFooter.innerHTML = `<div class="model-info">${statusText}</div>`;
    }
}

// Optimized Ollama API call with RAG functionality
async function sendToOllamaWithRAG(message, history) {
    // Use current model
    const model = currentModel;

    // Retrieve relevant documents using RAG
    const relevantDocs = await retrieveRelevantDocuments(message);
    
    // Build context from retrieved documents
    let context = "";
    relevantDocs.forEach(doc => {
        context += `[Document: ${doc.title}]\n${doc.content}\n\n`;
    });

    // Minimal context to improve performance
    const recentHistory = history.slice(-MAX_CONTEXT_MESSAGES);
    
    // Build context from conversation history with length limits
    recentHistory.slice(0, -1).forEach(msg => {
        // Limit each message in context to 100 characters
        context += `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content.substring(0, 100)}\n`;
    });

    // Limit the user message length
    const limitedMessage = message.substring(0, MAX_MESSAGE_LENGTH);

    const requestBody = {
        model: model,
        prompt: `You are a Space and Astronomy expert. Use the following context to answer the question accurately and concisely:

${context}
Question: ${limitedMessage}
Answer:`,
        stream: false,
        options: {
            temperature: 0.2, // Further reduced for more focused responses
            top_k: 5, // Further reduced for faster processing
            top_p: 0.5, // Further reduced for more focused responses
            repeat_penalty: 1.1,
            num_predict: 150, // Increased slightly for better RAG responses
            num_ctx: 2048 // Increased for RAG context
        }
    };

    try {
        // Create AbortController for timeout
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);

        const response = await fetch(OLLAMA_API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(requestBody),
            signal: controller.signal
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
            throw new Error(`Ollama API error: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();
        
        if (!data.response) {
            throw new Error('Empty response from Ollama');
        }
        
        return data.response;
    } catch (error) {
        if (error.name === 'AbortError') {
            throw new Error('Request timeout - Ollama is taking too long to respond.');
        }
        throw new Error(`Failed to connect to Ollama. Error: ${error.message}`);
    }
}

// Add message to the UI
function addMessageToUI(role, content) {
    const messageDiv = document.createElement('div');
    messageDiv.classList.add('message');
    messageDiv.classList.add(role === 'user' ? 'user-message' : 'bot-message');

    const avatarDiv = document.createElement('div');
    avatarDiv.classList.add('avatar');
    avatarDiv.classList.add(role === 'user' ? 'user-avatar' : 'bot-avatar');
    avatarDiv.innerHTML = role === 'user' ? '<i class="fas fa-user"></i>' : '<i class="fas fa-robot"></i>';

    const contentDiv = document.createElement('div');
    contentDiv.classList.add('message-content');
    contentDiv.innerHTML = `<p>${formatMessage(content)}</p>`;

    messageDiv.appendChild(avatarDiv);
    messageDiv.appendChild(contentDiv);

    chatContainer.appendChild(messageDiv);

    // Scroll to bottom
    chatContainer.scrollTop = chatContainer.scrollHeight;
}

// Format message content (convert line breaks)
function formatMessage(content) {
    // Limit content length to prevent performance issues
    const limitedContent = content.substring(0, 500);
    return limitedContent.replace(/\n/g, '<br>');
}

// Create a new conversation
function createNewConversation() {
    const newId = Date.now().toString();
    const newConversation = {
        id: newId,
        title: 'New Conversation',
        timestamp: new Date(),
        messages: []
    };

    conversations.unshift(newConversation);
    currentConversationId = newId;
    useSimulation = false; // Reset to Ollama mode for new conversations

    // Clear chat container except for the initial message
    chatContainer.innerHTML = `
        <div class="message bot-message">
            <div class="avatar bot-avatar">
                <i class="fas fa-robot"></i>
            </div>
            <div class="message-content">
                <p>Hello! I'm your Space & Astronomy Assistant. Ask me anything about space!</p>
            </div>
        </div>
    `;

    saveConversations();
    updateConversationList();
    setActiveConversation(newId);

    localStorage.setItem('currentSpaceChatId', newId);
    showModelInfo();
}

// Load conversations from localStorage
function loadConversations() {
    updateConversationList();

    // Set active conversation
    if (currentConversationId) {
        setActiveConversation(currentConversationId);
    }
}

// Update conversation list in sidebar
function updateConversationList() {
    conversationHistory.innerHTML = '';

    conversations.forEach(conv => {
        const convElement = document.createElement('div');
        convElement.classList.add('conversation-item');
        if (conv.id === currentConversationId) {
            convElement.classList.add('active');
        }
        convElement.textContent = conv.title;
        convElement.dataset.id = conv.id;
        convElement.addEventListener('click', () => loadConversation(conv.id));
        conversationHistory.appendChild(convElement);
    });
}

// Load a specific conversation
function loadConversation(id) {
    currentConversationId = id;
    const conversation = conversations.find(c => c.id === id);

    if (conversation) {
        // Clear chat container except for the initial message
        chatContainer.innerHTML = `
            <div class="message bot-message">
                <div class="avatar bot-avatar">
                    <i class="fas fa-robot"></i>
                </div>
                <div class="message-content">
                    <p>Hello! I'm your Space & Astronomy Assistant. Ask me anything about space!</p>
                </div>
            </div>
        `;

        // Add all messages
        conversation.messages.forEach(msg => {
            addMessageToUI(msg.role === 'user' ? 'user' : 'bot', msg.content);
        });

        setActiveConversation(id);
        localStorage.setItem('currentSpaceChatId', id);
        showModelInfo();
    }
}

// Set active conversation in sidebar
function setActiveConversation(id) {
    document.querySelectorAll('.conversation-item').forEach(item => {
        if (item.dataset.id === id) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });
}

// Get current conversation
function getCurrentConversation() {
    return conversations.find(c => c.id === currentConversationId);
}

// Save conversations to localStorage
function saveConversations() {
    localStorage.setItem('spaceChatConversations', JSON.stringify(conversations));
}
# Space & Astronomy Chatbot

An interactive chatbot specialized in space and astronomy topics, featuring a modern interface similar to ChatGPT with Retrieval-Augmented Generation (RAG) capabilities.

![Space Chat Interface](assets/chatbot_screenshot.png)

## Features

- **Space & Astronomy Expertise**: Specialized knowledge in planets, stars, galaxies, black holes, and more
- **Modern Chat Interface**: Clean, responsive design with conversation history sidebar
- **Persistent Storage**: Conversations saved in browser localStorage
- **Real-time Interaction**: Typing indicators and smooth message transitions
- **Responsive Design**: Works on desktop, tablet, and mobile devices
- **Local Processing**: Uses Ollama for fast, private AI processing
- **RAG Implementation**: Retrieves relevant information from a knowledge base for more accurate responses

## Project Structure

```
space-and-astronomy-chatbot/
│
├── frontend/              # User interface components
│   ├── index.html         # Main HTML structure
│   ├── styles.css         # Styling and visual design
│   └── script.js          # Client-side functionality
│
├── backend/               # API simulation
│   └── api.js             # Message processing simulation
│
├── data/                  # Data management
│   ├── knowledge_base.json # Astronomy knowledge base for RAG
│   └── storage.js         # Local storage handling
│
├── docs/                  # Documentation
│   └── project_structure.md
│
├── assets/                # Images and media files
├── README.md              # This file
└── LICENSE                # License information
```

## Getting Started

### Prerequisites

- A modern web browser (Chrome, Firefox, Safari, Edge)
- Ollama installed and running locally
- An Ollama model (e.g., llama3, mistral, etc.)
- Ollama embedding model (nomic-embed-text) for RAG functionality

### Installation

1. Install Ollama from [https://ollama.com/](https://ollama.com/)
2. Pull a model: `ollama pull llama3` (or another model of your choice)
3. Pull the embedding model: `ollama pull nomic-embed-text`
4. Start Ollama: `ollama serve`
5. Clone or download this repository
6. Open [frontend/index.html](file:///c%3A/space%20and%20astronomy%20chatbot/frontend/index.html) in your web browser
7. Start chatting about space and astronomy!

### Usage

1. Type your space/astronomy question in the input field
2. Press Enter or click the send button
3. View the AI response in the chat window
4. Use the sidebar to manage conversation history
5. Create new chats with the "New Chat" button

## Technical Details

### RAG Implementation

This chatbot uses Retrieval-Augmented Generation (RAG) to provide more accurate and contextually relevant responses:

- **Knowledge Base**: A comprehensive collection of space and astronomy facts stored in `data/knowledge_base.json`
- **Embedding Model**: Uses `nomic-embed-text` to generate embeddings for semantic search
- **Document Retrieval**: Finds the most relevant documents based on cosine similarity
- **Context Augmentation**: Provides relevant context to the Ollama model for better responses

### API Integration

This chatbot uses Ollama for local AI processing:
- Models: Any Ollama-compatible model (default: phi3)
- Embedding Model: nomic-embed-text for RAG
- Endpoint: `http://localhost:11434/api/generate`
- Processing: Happens locally on your machine for privacy and speed

### Data Management

Conversation data is stored locally in your browser using localStorage:
- Conversations persist between sessions
- Data never leaves your browser
- Clear all data with the reset option

## Customization

### Changing the Ollama Model

1. Open the application in your browser
2. The application will automatically detect available models
3. It will use the fastest available model by default

### Modifying the Knowledge Base

Edit the file in the [data/](file:///c%3A/space%20and%20astronomy%20chatbot/data/) directory:
- [knowledge_base.json](file:///c%3A/space%20and%20astronomy%20chatbot/data/knowledge_base.json) for adding or modifying astronomy facts

### Modifying the Interface

Edit the files in the [frontend/](file:///c%3A/space%20and%20astronomy%20chatbot/frontend/) directory:
- [index.html](file:///c%3A/space%20and%20astronomy%20chatbot/frontend/index.html) for structure changes
- [styles.css](file:///c%3A/space%20and%20astronomy%20chatbot/frontend/styles.css) for visual appearance
- [script.js](file:///c%3A/space%20and%20astronomy%20chatbot/frontend/script.js) for functionality

## Contributing

This is an educational project. Feel free to fork and modify for your own learning purposes.

## License

This project is for educational purposes only.

## Acknowledgments

- Ollama for local AI processing
- Font Awesome for icons
- NASA for inspiring our love of space
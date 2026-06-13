AgenticForge 🤖✨ — Custom AI Agent Builder & Playground

AgenticForge is a high-fidelity, single-file React application designed as a developer-grade sandbox to build, customize, and interact with multiple custom AI agents. Powered by Google Gemini models, the app integrates Google Search Grounding, Imagen-4 Image Synthesis, and realistic Text-to-Speech (TTS) Voice Synthesizers directly in a beautiful, responsive dark-themed dashboard.

🚀 Key Features

🤖 Custom Agent Studio (DNA Configuration): Design and fine-tune unlimited custom agents. Customize system prompts, creativity temperatures, visual signature gradients, and deployable tool packages.

🔍 Google Search Grounding: Equip your research agents with the real-time Google Search engine tool. Get up-to-date, verified information complete with interactive verification and source citations.

🎨 Imagen-4 Image Generation: Enable creative agents to synthesize and render beautiful high-resolution image outputs natively inside the chat thread based on user directives (using the [IMAGE_GEN: prompt] schema).

🔊 Vocal Synthesizer (Text-to-Speech): Listen to realistic vocal playbacks of your agent's responses. Select from 5 professional voice characters (Kore, Zephyr, Aoede, Fenrir, Leda) supporting warm, commanding, or professional tones.

💾 Local State Persistence: All your custom agents, visual profiles, and interactive chat histories are securely stored inside your browser's local storage (localStorage), keeping your data intact between sessions.

📱 Ultra-Responsive Workspace: A modern UI styled with Tailwind CSS, supporting collapsible navigation drawers, mobile-friendly design, state trackers, and smooth transitions.

🛠️ Technical Stack & Architecture

Frontend Core: React (Hooks, State Management, dynamic Refs)

Styling: Tailwind CSS

Icons: Lucide React

API Engine: Google Gemini API

Base LLM: gemini-2.5-flash-preview-09-2025

Image Engine: imagen-4.0-generate-001

TTS Engine: gemini-2.5-flash-preview-tts

🔧 Installation & Setup

To run AgenticForge locally, follow these simple steps:

1. Clone the Repository

git clone https://github.com/YOUR_GITHUB_USERNAME/agenticforge.git
cd agenticforge


2. Install Dependencies

Ensure you have Node.js installed, then run:

npm install lucide-react react react-dom


(Make sure Tailwind CSS is configured in your build system. If using Vite, configure Tailwind according to the official Tailwind Vite installation guide).

3. API Key Integration

Open App.jsx and look for the API key constant at the top of the file:

const apiKey = "YOUR_GEMINI_API_KEY"; // Insert your Google Gemini API key here


Note: Make sure not to commit your raw API Key directly to public GitHub repositories! Use environment variables or prompt inputs for production applications.

4. Run the Development Server

npm run dev


💡 Quick Start Guide

🧱 Preset Agent Templates

Upon launch, AgenticForge initializes with three expert presets:

Aether (Deep Researcher): Has Google Search enabled. Perfect for web investigation, source validation, and structural analysis.

Clio (Creative Muse): Has Image-Gen and Text-to-Speech enabled. Brainstorms ideas and generates beautiful custom illustrations. Try saying: "Draw a futuristic neon-lit city street" to trigger its rendering core.

Ada (Algorithm Architect): Designed for writing production-ready code with minimal latency.

🧬 Customizing an Agent

Click "+ Add" next to Workshop Agents in the sidebar.

Enter your Agent's name, role subtitle, and visual gradient.

Craft its System Prompt (defines its persona, boundaries, and communication style).

Select the temperature and select the tools (Search, Imagen, or Voice) this agent should have active.

Click Save Configuration and begin chatting!

📄 License

This project is licensed under the MIT License. Feel free to clone, edit, modify, and integrate this into your own personal AI assistant workflows!

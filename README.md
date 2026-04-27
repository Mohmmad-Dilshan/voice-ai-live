# 🎙️ Voice AI Live - Bilingual Assistant

<div align="center">

![GitHub stars](https://img.shields.io/github/stars/Mohmmad-Dilshan/voice-ai-live?style=for-the-badge&color=ffd700)
![GitHub forks](https://img.shields.io/github/forks/Mohmmad-Dilshan/voice-ai-live?style=for-the-badge&color=007bff)
![License](https://img.shields.io/github/license/Mohmmad-Dilshan/voice-ai-live?style=for-the-badge&color=28a745)
![NodeJS](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express.js](https://img.shields.io/badge/Express.js-000000?style=for-the-badge&logo=express&logoColor=white)
![OpenAI](https://img.shields.io/badge/OpenAI-412991?style=for-the-badge&logo=openai&logoColor=white)

**A high-performance, real-time bilingual voice assistant powered by OpenAI GPT-4o and ElevenLabs TTS.**

[Explore Features](#-features) • [Quick Start](#🚀-getting-started) • [Tech Stack](#🛠️-tech-stack) • [Demo](#-preview)

</div>

---

## ✨ Features

- 🤖 **Bilingual Support**: Seamlessly switch between Hindi and English conversations.
- ⚡ **Real-time Streaming**: Low-latency response streaming using Server-Sent Events (SSE).
- 🔊 **Premium TTS**: High-quality voice synthesis using ElevenLabs Multilingual models.
- 👄 **Lip-Sync Animation**: Dynamic visual feedback that syncs with the AI's speech.
- 📱 **Responsive Design**: Modern UI that looks great on all devices.
- 🛠️ **Secure Proxy**: Backend proxying to protect your API keys.

---

## 🛠️ Tech Stack

- **Backend**: Node.js, Express.js
- **AI Engine**: OpenAI GPT-4o-mini
- **Voice Synthesis**: ElevenLabs API
- **Frontend**: Vanilla JS, HTML5, CSS3
- **Communication**: SSE (Server-Sent Events) for real-time streaming.

---

## 🚀 Getting Started

### 1️⃣ Prerequisites

Ensure you have the following installed:
- [Node.js](https://nodejs.org/) (v16+ recommended)
- [NPM](https://www.npmjs.com/)

### 2️⃣ Installation

Clone the repository:
```bash
git clone https://github.com/Mohmmad-Dilshan/voice-ai-live.git
cd voice-ai-live
```

Install dependencies:
```bash
npm install
```

### 3️⃣ Environment Setup

Create a `.env` file in the root directory and add your API keys:

```env
OPENAI_API_KEY=your_openai_key_here
ELEVEN_API_KEY=your_elevenlabs_key_here
ELEVEN_VOICE_ID=21m00Tcm4TlvDq8ikWAM
PORT=3000
```

### 4️⃣ Run the App

```bash
npm start
```

Visit `http://localhost:3000` in your browser.

---

## 📁 Project Structure

```text
voice-ai-live/
├── public/
│   ├── app.js        # Frontend logic & Lip-sync
│   ├── index.html    # Main UI
│   └── style.css     # Premium styling
├── server.js         # Express backend & API proxy
├── package.json      # Dependencies
└── .env              # Sensitive API keys (ignored by git)
```

---

## 🤝 Contributing

Contributions are welcome! If you have any ideas or find a bug, feel free to open an issue or submit a pull request.

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.

---

<div align="center">

Built with ❤️ by [Mohmmad Dilshan](https://github.com/Mohmmad-Dilshan)

</div>

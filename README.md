<div align="center">

<img src="https://rohan-ai-two.vercel.app/logo.png" alt="Rohan AI logo" width="96" />

# Rohan **AI**

### *Your personal AI assistant.*
Ask anything. Get ideas, write code, solve problems, and get things done.

[![Live Demo](https://img.shields.io/badge/🚀_Live_Demo-rohan--ai--two.vercel.app-111?style=for-the-badge)](https://rohan-ai-two.vercel.app/)
![Next.js](https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![Vercel](https://img.shields.io/badge/Deployed_on-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)
![Status](https://img.shields.io/badge/status-live-brightgreen?style=for-the-badge)

[**✨ Features**](#-features) ·
[**🖼️ Tour**](#️-interactive-tour) ·
[**⌨️ Shortcuts**](#️-keyboard-shortcuts) ·
[**🏗️ Architecture**](#️-architecture) ·
[**🚀 Getting Started**](#-getting-started) ·
[**🗺️ Roadmap**](#️-roadmap) ·
[**❓ FAQ**](#-faq)

</div>

---

## 👋 What is Rohan AI?

**Rohan AI** is a clean, chat-first AI assistant web app. You open it, see a friendly prompt (*"What can I help you with?"*), and start talking. It is built as a personal workspace, with a sidebar for your conversations, a command palette for power users, and a library of ready-made prompts.

> 💡 **In one sentence:** a fast, minimal ChatGPT-style workspace you can call your own.

<table>
<tr>
<td width="25%" align="center">💬<br/><b>Chat</b><br/>Natural conversations</td>
<td width="25%" align="center">⚡<br/><b>Command Palette</b><br/>Everything via keyboard</td>
<td width="25%" align="center">🧭<br/><b>Explore Prompts</b><br/>Jump-start ideas</td>
<td width="25%" align="center">⚙️<br/><b>Settings</b><br/>Make it yours</td>
</tr>
</table>

---

## ✨ Features

Click any feature to expand it.

<details>
<summary><b>💬 New chat &amp; conversation history</b></summary>

<br/>

- Start a fresh conversation any time with the **New chat** button in the sidebar.
- Your conversations are listed in the sidebar. Until you start one, it shows: *"Your conversations will appear here."*
- Each chat is its own thread, so topics never get mixed up.

</details>

<details>
<summary><b>⚡ Command palette (<code>Ctrl</code> + <code>K</code>)</b></summary>

<br/>

Press <kbd>Ctrl</kbd> + <kbd>K</kbd> from anywhere to open the command palette. It is the fastest way to move around the app without touching the mouse.

</details>

<details>
<summary><b>🧭 Explore prompts</b></summary>

<br/>

Not sure what to ask? Open **Explore prompts** (or hit **Browse more prompts** on the home screen) to pick from a library of starting points.

</details>

<details>
<summary><b>🚀 Quick-start prompt cards</b></summary>

<br/>

The home screen ships with four one-click starters:

| Card | Category | Prompt |
|:--:|:--|:--|
| 💻 | **Build a website** | *Help me build a modern website using Next.js* |
| 🧠 | **Explain something** | *Explain artificial intelligence in simple words* |
| ✍️ | **Write something** | *Write a professional email for my business* |
| ⚡ | **Solve a problem** | *Write a JavaScript function to reverse a string with examples* |

</details>

<details>
<summary><b>⚙️ Settings &amp; personal workspace</b></summary>

<br/>

- A **Settings** entry lives in the sidebar footer.
- Your profile appears as a **Personal workspace** card with an avatar badge.

</details>

<details>
<summary><b>⌨️ Chat-friendly input</b></summary>

<br/>

- <kbd>Enter</kbd> sends your message.
- <kbd>Shift</kbd> + <kbd>Enter</kbd> inserts a new line.
- A gentle reminder sits under the box: *Rohan AI can make mistakes. Check important information.*

</details>

---

## 🖼️ Interactive Tour

Pick a screen to see what lives there.

<details open>
<summary><b>1️⃣ The Sidebar (left)</b></summary>

```text
┌──────────────────────┐
│  [logo]  Rohan AI    │
│                      │
│  ＋ New chat         │
│                      │
│  Your conversations  │
│  will appear here.   │
│                      │
│  ⌘ Command palette   │
│     Ctrl K           │
│  🧭 Explore prompts  │
│  ⚙️ Settings         │
│                      │
│  (R) Rohan AI User   │
│      Personal space  │
└──────────────────────┘
```

</details>

<details>
<summary><b>2️⃣ The Welcome Screen (center)</b></summary>

```text
        [ logo ]
     YOUR AI ASSISTANT

   What can I help you with?

 Ask Rohan anything. Get ideas, write
 code, solve problems, and get things done.

 ┌────────────┐ ┌────────────┐
 │ 💻 Build a │ │ 🧠 Explain │
 │   website  │ │ something  │
 └────────────┘ └────────────┘
 ┌────────────┐ ┌────────────┐
 │ ✍️ Write   │ │ ⚡ Solve a │
 │ something  │ │   problem  │
 └────────────┘ └────────────┘

        Browse more prompts
```

</details>

<details>
<summary><b>3️⃣ The Message Box (bottom)</b></summary>

- Type your question, then press <kbd>Enter</kbd>.
- Need multiple lines? <kbd>Shift</kbd> + <kbd>Enter</kbd>.
- Footer note reminds you to double-check important answers.

</details>

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
|:--|:--|
| <kbd>Ctrl</kbd> + <kbd>K</kbd> | Open the command palette |
| <kbd>Enter</kbd> | Send message |
| <kbd>Shift</kbd> + <kbd>Enter</kbd> | New line in message |

---

## 🏗️ Architecture

> 🔎 **Note:** the diagram below is a high-level picture based on how the live site behaves. Adjust it to match your real code.

```mermaid
flowchart LR
    U([👤 User]) -->|types a message| UI[💬 Chat UI<br/>Next.js + React]
    UI -->|Ctrl K| CP[⚡ Command Palette]
    UI -->|Browse prompts| EP[🧭 Explore Prompts]
    UI -->|Send| API[🔌 API Route]
    API -->|prompt| LLM[🧠 AI Model]
    LLM -->|response| API
    API -->|stream / reply| UI
    UI --> SB[(🗂️ Conversation list<br/>sidebar)]
```

### 🔄 A message's journey

```mermaid
sequenceDiagram
    actor You
    participant UI as Chat UI
    participant API as API Route
    participant AI as AI Model
    You->>UI: Type prompt + Enter
    UI->>API: POST /api/chat
    API->>AI: Forward conversation
    AI-->>API: Generated answer
    API-->>UI: Return response
    UI-->>You: Show reply in thread
```

---

## 🧰 Tech Stack

| Layer | Technology |
|:--|:--|
| Framework | **Next.js** (React) |
| Hosting | **Vercel** |
| Styling | *Add yours, e.g. Tailwind CSS* |
| AI provider | *Add yours, e.g. Anthropic, OpenAI, local model* |

---

## 🚀 Getting Started

> 📌 These steps assume a standard Next.js project. Rename folders and variables to match your repo.

<details open>
<summary><b>Step 1: Clone [&amp](https://github.com/Rohan-Badhe/Rohan-AI.git); install</b></summary>

```bash
git clone https://github.com/<your-username>/<your-repo>.git
cd <your-repo>
npm install
```

</details>

<details>
<summary><b>Step 2: Add environment variables</b></summary>

Create a `.env.local` file in the project root:

```bash
# Example only: use the key for whichever AI provider you connect
AI_API_KEY=your_api_key_here
```

> ⚠️ Never commit `.env.local`. Make sure it is listed in `.gitignore`.

</details>

<details>
<summary><b>Step 3: Run it</b></summary>

```bash
npm run dev
```

Open **http://localhost:3000** and start chatting. 🎉

</details>

<details>
<summary><b>Step 4: Deploy to Vercel</b></summary>

```bash
npm i -g vercel
vercel
```

Or import the repo from the Vercel dashboard and add your environment variables there.

</details>

---

## 🗂️ Suggested Project Structure

<details>
<summary><b>Click to view</b></summary>

```text
rohan-ai/
├── public/
│   └── logo.png            # App logo
├── app/
│   ├── layout.js           # Root layout + metadata
│   ├── page.js             # Welcome screen + chat
│   └── api/
│       └── chat/route.js   # AI request handler
├── components/
│   ├── Sidebar.jsx         # New chat, history, settings
│   ├── ChatWindow.jsx      # Message thread
│   ├── PromptCards.jsx     # Quick-start cards
│   └── CommandPalette.jsx  # Ctrl K palette
├── .env.local
└── package.json
```

</details>

---

## 🗺️ Roadmap

- [x] Chat-first welcome screen
- [x] Sidebar with *New chat*
- [x] Command palette (<kbd>Ctrl</kbd> + <kbd>K</kbd>)
- [x] Explore prompts library
- [x] Quick-start prompt cards
- [ ] Persistent conversation history
- [ ] Dark / light theme toggle
- [ ] Voice input
- [ ] File and image uploads
- [ ] Share a conversation link
- [ ] Multi-model picker

> ✅ = visible on the live site today · ⬜ = ideas to build next (edit freely).

---

## ❓ FAQ

<details>
<summary><b>Is Rohan AI always right?</b></summary>

No. Like any AI assistant, it can make mistakes. Always double-check important information.

</details>

<details>
<summary><b>How do I start a new conversation?</b></summary>

Click **New chat** in the sidebar.

</details>

<details>
<summary><b>I don't know what to ask. Help!</b></summary>

Try one of the four prompt cards on the home screen, or open **Explore prompts** for more ideas.

</details>

<details>
<summary><b>How do I jump around quickly?</b></summary>

Press <kbd>Ctrl</kbd> + <kbd>K</kbd> to open the command palette.

</details>

---

## 🤝 Contributing

1. 🍴 Fork the repo
2. 🌿 Create a branch: `git checkout -b feature/amazing-idea`
3. 💾 Commit: `git commit -m "Add amazing idea"`
4. 📤 Push: `git push origin feature/amazing-idea`
5. 🔁 Open a Pull Request

---

## 📄 License

Distributed under the **MIT License**. See `LICENSE` for details.

---

<div align="center">

**Made with ❤️ and a lot of ☕**

[🚀 Try Rohan AI live](https://rohan-ai-two.vercel.app/) · [⬆ Back to top](#rohan-ai)

</div>

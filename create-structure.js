
const fs = require("fs");
const path = require("path");

const folders = [
  "src/app/api/chat",
  "src/components",
  "src/components/chat",
  "src/components/layout",
  "src/lib",
  "src/hooks",
  "src/utils",
  "src/constants",
  "src/types",
  "public/images",
  "public/icons",
];

const files = [
  "src/app/api/chat/route.js",

  "src/components/chat/ChatWindow.jsx",
  "src/components/chat/ChatInput.jsx",
  "src/components/chat/MessageBubble.jsx",
  "src/components/chat/TypingIndicator.jsx",

  "src/components/layout/Sidebar.jsx",
  "src/components/layout/Header.jsx",

  "src/lib/anthropic.js",
  "src/lib/utils.js",

  "src/hooks/useChat.js",

  "src/utils/formatMessage.js",

  "src/constants/index.js",

  ".env.local",
];

console.log("\n🚀 Creating Rohan AI structure...\n");

folders.forEach((folder) => {
  const folderPath = path.join(process.cwd(), folder);

  fs.mkdirSync(folderPath, { recursive: true });

  console.log("📁 Created:", folder);
});

files.forEach((file) => {
  const filePath = path.join(process.cwd(), file);

  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, "");
    console.log("📄 Created:", file);
  } else {
    console.log("⏭️ Already exists:", file);
  }
});

console.log("\n✅ Rohan AI structure created successfully!");

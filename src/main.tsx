// src/main.tsx
// Entry point for the Family Money Manager React app

import { createRoot } from "react-dom/client";
import App from "./ui/App";
import "./index.css"; // This imports the styles

const container = document.getElementById("root");
if (container) {
  const root = createRoot(container);
  root.render(<App />);
} else {
  console.error("Root container not found");
}

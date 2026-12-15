import "./core/audio/toneBootstrap";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { GauntletDirector } from "@/core/GauntletDirector";
import { installQAErrorCapture } from "@/core/qa/QABridge";

installQAErrorCapture();

GauntletDirector.init();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

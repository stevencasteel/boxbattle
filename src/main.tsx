import { createRoot } from "react-dom/client";
import "@fontsource-variable/jost";
import "@/app/styles/styles.css";
import { App } from "@/app/App";

createRoot(document.getElementById("root")!).render(<App />);

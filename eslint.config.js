import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";
import { defineConfig, globalIgnores } from "eslint/config";

/**
 * Who may know about whom. The engine knows nothing. The game knows the engine and the sound. The art looks at the
 * game and never the other way round. The app is the page they all live in, and nobody knows about that.
 */
const stranger = (folder, ...forbidden) => ({
  files: [`src/${folder}/**/*.ts`],
  rules: {
    "no-restricted-imports": [
      "error",
      { patterns: forbidden.map((f) => ({ group: [`@/${f}`, `@/${f}/**`], message: `${folder}/ may not know about ${f}/.` })) },
    ],
  },
});

export default defineConfig([
  globalIgnores(["dist", "kits", ".claude"]),
  {
    files: ["**/*.{ts,tsx}"],
    extends: [js.configs.recommended, tseslint.configs.recommended, reactHooks.configs.flat.recommended, reactRefresh.configs.vite],
    languageOptions: {
      globals: globals.browser,
    },
    rules: {
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/immutability": "warn",
      "react-hooks/exhaustive-deps": "warn",
      "react-refresh/only-export-components": "off",
    },
  },
  stranger("engine", "game", "audio", "art", "app"),
  stranger("audio", "game", "art", "app"),
  stranger("game", "art", "app"),
  stranger("art", "app"),
]);

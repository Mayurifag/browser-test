import js from "@eslint/js";
import globals from "globals";

export default [
  js.configs.recommended,
  {
    files: ["bin/browser-test", "browser-mcp-template/cdp-tampermonkey.js"],
    languageOptions: { sourceType: "commonjs", globals: globals.node },
  },
  {
    files: ["browser-mcp-template/*.user.js"],
    languageOptions: { sourceType: "script", globals: globals.browser },
  },
];

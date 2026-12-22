import ts from "typescript-eslint";
export default [
  {
    files: ["src/server/**/*.ts"],
    languageOptions: { parser: ts.parser },
    plugins: { "@typescript-eslint": ts.plugin },
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "no-debugger": "error",
    },
  },
  {
    files: ["src/server/services/**/{actions,queries}/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: ["**/actions/**", "**/queries/**", "**/*-service"] },
      ],
    },
  },
  {
    files: ["src/{routes,components}/**/*.tsx"],
    languageOptions: { parser: ts.parser },
    rules: {
      "no-restricted-imports": ["error", { patterns: ["**/server/**"] }],
    },
  },
];

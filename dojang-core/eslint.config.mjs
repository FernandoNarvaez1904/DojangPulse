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
    files: [
      "src/{routes,components,client,lib,modules}/**/*.{ts,tsx}",
      "src/*.tsx",
    ],
    languageOptions: { parser: ts.parser },
    plugins: { "@typescript-eslint": ts.plugin },
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["**/server/**", "**/worker", "**/api"],
              allowTypeImports: true,
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/**/*.tsx"],
    ignores: ["src/components/ui/**"],
    rules: {
      "no-restricted-globals": [
        "error",
        { name: "confirm", message: "Use Confirmation or ConfirmButton." },
      ],
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "JSXOpeningElement[name.name=/^(button|input|select|textarea|label|table|progress|dialog)$/]",
          message: "Use the themed shadcn component from @/components/ui.",
        },
        {
          selector: "ImportDeclaration[source.value=/^@base-ui/]",
          message: "Import the themed component from @/components/ui.",
        },
      ],
    },
  },
];

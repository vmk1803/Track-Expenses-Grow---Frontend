import nextJest from "next/jest.js";

const createJestConfig = nextJest({ dir: "./" });

// Jest can't require() ES modules on Node below 24.9. These ship only as ES modules, except zod,
// which ai loads by a direct path to one of its ES module files.
const ESM_PACKAGES = ["ai", "@ai-sdk", "@workflow", "jose", "zod"];

const buildConfig = createJestConfig({
  testEnvironment: "jsdom",
  setupFiles: ["<rootDir>/jest.setup.mjs"],
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/src/$1",
    "^react-markdown$": "<rootDir>/__mocks__/react-markdown.js",
    "^remark-gfm$": "<rootDir>/__mocks__/remark-gfm.js",
  },
});

export default async function jestConfig() {
  const config = await buildConfig();
  // Jest skips a file that matches any pattern, so the packages must be added to the
  // exceptions inside next/jest's node_modules pattern rather than in a pattern of their own.
  const nextExceptions = "/node_modules/(?!.pnpm)(?!(";
  const [nodeModulesPattern, ...otherPatterns] = config.transformIgnorePatterns;
  if (!nodeModulesPattern.startsWith(nextExceptions)) {
    throw new Error(`next/jest changed its transformIgnorePatterns: ${nodeModulesPattern}`);
  }
  return {
    ...config,
    transformIgnorePatterns: [
      nodeModulesPattern.replace(nextExceptions, `${nextExceptions}${ESM_PACKAGES.join("|")}|`),
      ...otherPatterns,
    ],
  };
}

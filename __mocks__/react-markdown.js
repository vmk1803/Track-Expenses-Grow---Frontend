// react-markdown is ESM-only and next/jest doesn't transform node_modules, so tests get plain text.
module.exports = function ReactMarkdown({ children }) {
  return children;
};

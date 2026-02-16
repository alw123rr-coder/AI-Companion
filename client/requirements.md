## Packages
react-markdown | For rendering markdown in chat messages
remark-gfm | GitHub Flavored Markdown support for react-markdown
framer-motion | For smooth message entry animations
clsx | For conditional class names (usually installed but good to ensure)
tailwind-merge | For merging tailwind classes

## Notes
The backend provides a streaming endpoint for chat messages at POST /api/conversations/:id/messages.
The stream returns SSE events with JSON data: { content: string } or { done: true }.
The frontend needs to handle this stream to update the UI in real-time.

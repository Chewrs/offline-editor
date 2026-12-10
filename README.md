# Offline Web Editor

A small, offline code editor for HTML, CSS and JavaScript, built with Monaco Editor. My brother needed a decent editor for school, where the computers have no internet access and don't allow software installation or programs to run from USB drives. 

This is also my first JavaScript project! Most of the code was written with ChatGPT while I tried to understand how it all works.
## Features

- Syntax highlighting and smart autocompletion for HTML, CSS and JavaScript.
- Open, edit and save local files directly.
- Keyboard shortcuts.
- Fully offline, no installation required.

## Getting started

### Use the editor

Download the ZIP file from [Releases](https://github.com/Chewrs/offline-editor/releases), extract it and open `index.html` in Chrome or Edge.

No installation, server or internet connection is required.

### Build from source

Git, Node.js and npm are required.

```sh
git clone https://github.com/Chewrs/offline-editor.git
cd offline-editor
npm ci
npm run build
```

Open `dist/index.html` in Chrome or Edge.

### Development

After cloning the repository and installing dependencies, start the development server:

```sh
npm run dev
```

Open the local URL displayed in the terminal. Changes to the source code are automatically reflected in the browser.

## Project structure

```text
offline-editor/
├── .gitignore
├── LICENSE
├── README.md
├── index.html       # Editor interface
├── main.js          # Application logic
├── vite.config.mjs  # Build configuration
├── package.json
├── package-lock.json
├── node_modules/    # Installed dependencies
└── dist/            # Production build
```

## Implementation notes

- Monaco Editor 0.58.0 uses package exports that map public imports to `esm/vs/`. Do not include `esm/vs/` in worker import paths.
- Import workers using `?worker&inline` and configure `self.MonacoEnvironment.getWorker()` for the editor, HTML, CSS and JavaScript workers.
- Example worker import: `monaco-editor/language/typescript/ts.worker.js?worker&inline`.
- Embedded JavaScript: extract the contents of `<script>` into a virtual JavaScript model and request completions from `getJavaScriptWorker()`. Translate positions back into the HTML document.
- Embedded CSS: extract `<style>` contents, create a `TextDocument`, and call `getCSSLanguageService().doComplete()` using the parsed stylesheet. Map completion edits back into HTML.
- Direct saving: retain the file handle returned by `showOpenFilePicker()`, then use `createWritable()`, `write()` and `close()` to overwrite the file. Use `showSaveFilePicker()` for new files and Save As.

## Vite configuration

```js
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

export default defineConfig({
    plugins: [viteSingleFile()],
    base: "./",
    build: { target: "esnext" }
});
```

The `.mjs` extension avoids CommonJS configuration warnings. The relative base path supports local deployment.

## Build and deploy

```sh
npm run build
open -a "Google Chrome" dist/index.html
```

The second command opens the build on macOS. Copy the entire `dist/` directory onto a USB drive, including any generated worker files. Open `index.html` in Chrome or Edge on Windows. No Node.js, npm or local server is required on the target computer if offline browser tests pass.

## Keyboard shortcuts

| Windows | Action |
|---|---|
| Ctrl + S | Save |
| Ctrl + Shift + S | Save As |
| Ctrl + Space | Trigger suggestions |
| Ctrl + F | Find |
| Ctrl + H | Replace |
| Ctrl + Z | Undo |

## Testing and troubleshooting

- Test with the internet disconnected and the browser restarted.
- JavaScript: type `document.` or declare `const message = "Hello";` and type `message.` to verify type-aware suggestions.
- CSS: type `backg` or `display:` inside a CSS rule.
- Test both standalone languages and embedded HTML blocks.
- Open a disposable file, modify it, save it and verify that the original was overwritten.
- If suggestions fail, check the browser console for worker errors.
- Run `npm audit` to review dependency vulnerabilities. Avoid blindly using `npm audit fix --force`, which can downgrade Monaco or introduce breaking changes. Earlier builds reported DOMPurify vulnerabilities; an npm override alone may not replace bundled copies.

## Limitations

- Chrome or Edge is recommended. Managed school browsers may restrict local files or filesystem permissions.
- Embedded completion currently relies on closed `<script>` and `<style>` blocks.
- Embedded JavaScript parameter hints, diagnostics and full documentation are not implemented.
- The single-file build plugin may still emit separate worker files; keep the entire production directory.

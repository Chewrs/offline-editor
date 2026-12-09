import * as monaco from "monaco-editor";

import EditorWorker from
    "monaco-editor/editor/editor.worker.js?worker&inline";

import HTMLWorker from
    "monaco-editor/language/html/html.worker.js?worker&inline";

import CSSWorker from
    "monaco-editor/language/css/css.worker.js?worker&inline";

import JSWorker from
    "monaco-editor/language/typescript/ts.worker.js?worker&inline";
import {
    getJavaScriptWorker
} from "monaco-editor/languages/features/typescript/register";
import { getCSSLanguageService } from
    "vscode-css-languageservice";

import { TextDocument } from
    "vscode-languageserver-textdocument";

self.MonacoEnvironment = {
    getWorker(_, label) {
        if (label === "html") {
            return new HTMLWorker();
        }

        if (label === "css") {
            return new CSSWorker();
        }

        if (label === "javascript" ||
            label === "typescript") {
            return new JSWorker();
        }

        return new EditorWorker();
    }
};

const editor = monaco.editor.create(
    document.getElementById("editor"),
    {
        value: "",
        language: "html",
        theme: "vs-dark",
        automaticLayout: true,
        fontSize: 16,
        tabSize: 4,

        minimap: {
            enabled: false
        },

        quickSuggestions: {
            other: true,
            comments: false,
            strings: true
        },

        quickSuggestionsDelay: 50,
        suggestOnTriggerCharacters: true,
        acceptSuggestionOnEnter: "on",
        tabCompletion: "on",
        wordBasedSuggestions: "matchingDocuments",

        parameterHints: {
            enabled: true
        },

        autoClosingBrackets: "always",
        autoClosingQuotes: "always",
        autoSurround: "languageDefined",
        autoIndent: "full",

        formatOnType: true,
        formatOnPaste: true,

        bracketPairColorization: {
            enabled: true
        },

        folding: true,
        mouseWheelZoom: true,
        linkedEditing: true
    }
);
const language = document.getElementById("language");

language.addEventListener("change", function () {
    monaco.editor.setModelLanguage(
        editor.getModel(),
        language.value
    );
});

document.getElementById("open").onclick = function () {
    const input = document.createElement("input");

    input.type = "file";
    input.accept = ".html,.css,.js";

    input.onchange = async function () {
        const file = input.files[0];

        if (!file) return;

        editor.setValue(await file.text());

        if (file.name.endsWith(".html")) {
            language.value = "html";
        } else if (file.name.endsWith(".css")) {
            language.value = "css";
        } else if (file.name.endsWith(".js")) {
            language.value = "javascript";
        }

        monaco.editor.setModelLanguage(
            editor.getModel(),
            language.value
        );
    };

    input.click();
};

document.getElementById("save").onclick = function () {
    const extensions = {
        html: "html",
        css: "css",
        javascript: "js"
    };

    const blob = new Blob(
        [editor.getValue()],
        { type: "text/plain" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "code." + extensions[language.value];
    link.click();

    setTimeout(function () {
        URL.revokeObjectURL(url);
    }, 1000);
};

const virtualJS = monaco.editor.createModel(
    "",
    "javascript",
    monaco.Uri.parse("inmemory://model/embedded.js")
);

monaco.languages.registerCompletionItemProvider("html", {
    triggerCharacters: [".", "(", '"', "'", " "],

    async provideCompletionItems(model, position) {
        const html = model.getValue();
        const offset = model.getOffsetAt(position);

        const scripts = html.matchAll(
            /<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi
        );

        for (const script of scripts) {
            const start = script.index
                + script[0].indexOf(">") + 1;

            const end = start + script[1].length;

            if (offset < start || offset > end) {
                continue;
            }

            virtualJS.setValue(script[1]);

            const getWorker = await getJavaScriptWorker();
            const worker = await getWorker(virtualJS.uri);

            const result =
                await worker.getCompletionsAtPosition(
                    virtualJS.uri.toString(),
                    offset - start
                );

            if (!result) {
                return { suggestions: [] };
            }

            const word = model.getWordUntilPosition(position);

            const range = new monaco.Range(
                position.lineNumber,
                word.startColumn,
                position.lineNumber,
                word.endColumn
            );

            return {
                suggestions: result.entries.map(entry => ({
                    label: entry.name,
                    insertText: entry.name,
                    kind: monaco.languages.CompletionItemKind.Property,
                    sortText: entry.sortText,
                    range: range
                }))
            };
        }

        return { suggestions: [] };
    }
});
const cssService = getCSSLanguageService();

monaco.languages.registerCompletionItemProvider("html", {
    triggerCharacters: [".", "#", ":", "-", " ", ";"],

    provideCompletionItems(model, position) {
        const html = model.getValue();
        const offset = model.getOffsetAt(position);

        const styles = html.matchAll(
            /<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi
        );

        for (const style of styles) {
            const start = style.index
                + style[0].indexOf(">") + 1;

            const end = start + style[1].length;

            if (offset < start || offset > end) {
                continue;
            }

            const css = style[1];

            const document = TextDocument.create(
                "file:///embedded.css",
                "css",
                model.getVersionId(),
                css
            );

            const stylesheet =
                cssService.parseStylesheet(document);

            const cssPosition =
                document.positionAt(offset - start);

            const result = cssService.doComplete(
                document,
                cssPosition,
                stylesheet
            );

            const suggestions = result.items.map(item => {
                const edit = item.textEdit;
                const word = model.getWordUntilPosition(position);

                let range = new monaco.Range(
                    position.lineNumber,
                    word.startColumn,
                    position.lineNumber,
                    word.endColumn
                );

                if (edit && edit.range) {
                    const from = model.getPositionAt(
                        start + document.offsetAt(edit.range.start)
                    );

                    const to = model.getPositionAt(
                        start + document.offsetAt(edit.range.end)
                    );

                    range = new monaco.Range(
                        from.lineNumber,
                        from.column,
                        to.lineNumber,
                        to.column
                    );
                }

                return {
                    label: item.label,
                    insertText: edit?.newText
                        ?? item.insertText
                        ?? item.label,

                    kind: monaco.languages.CompletionItemKind.Property,

                    documentation: typeof item.documentation === "string"
                        ? item.documentation
                        : item.documentation?.value,

                    detail: item.detail,
                    sortText: item.sortText,
                    range: range,

                    insertTextRules: item.insertTextFormat === 2
                        ? monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet
                        : undefined
                };
            });

            return {
                suggestions: suggestions,
                incomplete: result.isIncomplete
            };
        }

        return { suggestions: [] };
    }
});

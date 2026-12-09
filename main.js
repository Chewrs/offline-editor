import * as monaco from "monaco-editor";

import EditorWorker from
    "monaco-editor/editor/editor.worker.js?worker&inline";

import HTMLWorker from
    "monaco-editor/language/html/html.worker.js?worker&inline";

import CSSWorker from
    "monaco-editor/language/css/css.worker.js?worker&inline";

import JSWorker from
    "monaco-editor/language/typescript/ts.worker.js?worker&inline";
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
        minimap: { enabled: false },
        quickSuggestions: true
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

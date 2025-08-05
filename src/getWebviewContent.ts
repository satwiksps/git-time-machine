import * as vscode from 'vscode';

export function getWebviewContent(): string {
    const today = new Date();
    const currentDay = String(today.getDate()).padStart(2, '0');
    const currentMonth = String(today.getMonth() + 1).padStart(2, '0'); // .getMonth() is 0-indexed
    const currentYear = today.getFullYear();
    const currentTime = today.toTimeString().split(' ')[0]; // Extracts HH:MM:SS

    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Git Time Machine</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol";
            padding: 1em 2em;
            color: var(--vscode-editor-foreground);
            background-color: var(--vscode-editor-background);
        }
        .container {
            max-width: 600px;
            margin: 0 auto;
        }
        h1 {
            color: var(--vscode-textLink-foreground);
            border-bottom: 1px solid var(--vscode-editorWidget-border);
            padding-bottom: 10px;
        }
        .form-group {
            margin-bottom: 15px;
        }
        label {
            display: block;
            margin-bottom: 5px;
        }
        textarea, input {
            width: 100%;
            padding: 8px;
            border: 1px solid var(--vscode-input-border);
            background-color: var(--vscode-input-background);
            color: var(--vscode-input-foreground);
            border-radius: 4px;
            box-sizing: border-box; /* Important */
        }
        textarea {
            height: 100px;
            resize: vertical;
        }
        .date-group, .time-group {
            display: flex;
            gap: 10px;
            align-items: center;
        }
        .date-group input {
            flex: 1;
            text-align: center;
        }
        .time-group input[type="time"] {
            flex-grow: 1;
        }
        .time-group label {
            margin: 0;
            display: flex;
            align-items: center;
        }
        .time-group input[type="checkbox"] {
            width: auto;
            margin-left: 5px;
        }
        button {
            padding: 10px 15px;
            border: none;
            background-color: var(--vscode-button-background);
            color: var(--vscode-button-foreground);
            border-radius: 4px;
            cursor: pointer;
            width: 100%;
            font-size: 1em;
        }
        button:hover {
            background-color: var(--vscode-button-hoverBackground);
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>Git Time Machine</h1>
        <div class="form-group">
            <label for="commit-message">Commit Message:</label>
            <textarea id="commit-message" required></textarea>
        </div>

        <div class="form-group">
            <label for="day">Date (DD/MM/YYYY):</label>
            <div class="date-group">
                <!-- CORRECTED VALUES HERE -->
                <input type="number" id="day" min="1" max="31" placeholder="Day" value="${currentDay}" required>
                <span>/</span>
                <input type="number" id="month" min="1" max="12" placeholder="Month" value="${currentMonth}" required>
                <span>/</span>
                <input type="number" id="year" min="1970" max="2100" placeholder="Year" value="${currentYear}" required>
            </div>
        </div>
        
        <div class="form-group time-group">
            <label for="time">Time:</label>
            <input type="time" id="time" step="1" value="${currentTime}" required>
            <label>
                <input type="checkbox" id="random-time"> Random
            </label>
        </div>

        <button id="commit-button">Commit</button>
    </div>

    <script>
        const vscode = acquireVsCodeApi();

        const commitButton = document.getElementById('commit-button');
        const messageInput = document.getElementById('commit-message');
        const dayInput = document.getElementById('day');
        const monthInput = document.getElementById('month');
        const yearInput = document.getElementById('year');
        const timeInput = document.getElementById('time');
        const randomTimeCheckbox = document.getElementById('random-time');

        randomTimeCheckbox.addEventListener('change', () => {
            timeInput.disabled = randomTimeCheckbox.checked;
        });

        commitButton.addEventListener('click', () => {
            const message = messageInput.value;
            const day = dayInput.value;
            const month = monthInput.value;
            const year = yearInput.value;
            const time = timeInput.value;
            const randomTime = randomTimeCheckbox.checked;

            if (!message || !day || !month || !year) {
                console.error("All fields must be filled out.");
                return;
            }

            vscode.postMessage({
                command: 'commit',
                data: { message, day, month, year, time, randomTime }
            });
        });
    </script>
</body>
</html>`;
}


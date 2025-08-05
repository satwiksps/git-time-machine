import * as vscode from 'vscode';
import { exec } from 'child_process';
import { getWebviewContent } from './getWebviewContent';

export function activate(context: vscode.ExtensionContext) {
    console.log('Congratulations, your extension "git-time-machine" is now active!');

    const statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
    statusBarItem.command = 'git-time-machine.commit';
    statusBarItem.text = `$(history) Git Time Machine`;
    statusBarItem.tooltip = 'Create a backdated Git commit';
    statusBarItem.show();
    context.subscriptions.push(statusBarItem);

    let commandDisposable = vscode.commands.registerCommand('git-time-machine.commit', async () => {
        const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
        if (!workspaceFolder) {
            vscode.window.showErrorMessage('Please open a folder or workspace to use Git Time Machine.');
            return;
        }
        const cwd = workspaceFolder.uri.fsPath;

        try {
            await runCommand('git rev-parse --is-inside-work-tree', cwd);
        } catch (error) {
            vscode.window.showErrorMessage('This is not a Git repository. Please initialize one with "git init".');
            return;
        }

        const statusOutput = await runCommand('git status --porcelain', cwd);
        if (!statusOutput.trim()) {
            vscode.window.showInformationMessage('No changes to commit. Your working tree is clean.');
            return;
        }

        const parseGitStatus = (line: string): string => {
            const trimmedLine = line.trim();
            const firstSpaceIndex = trimmedLine.indexOf(' ');
            if (firstSpaceIndex > -1) {
                let path = trimmedLine.substring(firstSpaceIndex + 1);
                if (trimmedLine.startsWith('R')) {
                    const parts = path.split(' -> ');
                    if (parts.length === 2) {
                        path = parts[1];
                    }
                }
                return path;
            }
            return trimmedLine;
        };

        const allFilesOption: vscode.QuickPickItem = { label: 'Commit ALL Changes' };
        const separator: vscode.QuickPickItem = { label: 'Individual Files', kind: vscode.QuickPickItemKind.Separator };
        const changedFileItems: vscode.QuickPickItem[] = statusOutput.trim().split('\n').filter(line => line).map(line => ({ label: parseGitStatus(line) }));
        const fileOptions: vscode.QuickPickItem[] = [allFilesOption, separator, ...changedFileItems];

        const selectedItems = await vscode.window.showQuickPick(fileOptions, { canPickMany: true, placeHolder: 'Select files to commit' });

        if (!selectedItems || selectedItems.length === 0) {
            vscode.window.showInformationMessage('Commit cancelled.');
            return;
        }

        const selectedLabels = selectedItems.map(item => item.label);
        const filesToCommit = selectedLabels.includes(allFilesOption.label) ? ['.'] : selectedLabels;

        const panel = vscode.window.createWebviewPanel('gitTimeMachine', 'Git Time Machine Commit', vscode.ViewColumn.One, { enableScripts: true });
        panel.webview.html = getWebviewContent();

        panel.webview.onDidReceiveMessage(
            async message => {
                if (message.command === 'commit') {
                    await performCommit(message.data, filesToCommit, cwd);
                    panel.dispose();
                }
            },
            undefined,
            context.subscriptions
        );
    });

    context.subscriptions.push(commandDisposable);
}

async function performCommit(data: { message: string; day: string; month: string; year: string; time: string; randomTime: boolean }, files: string[], cwd: string) {
    try {
        const authorName = (await runCommand('git config user.name', cwd)).trim();
        const authorEmail = (await runCommand('git config user.email', cwd)).trim();

        if (!authorName || !authorEmail) {
            vscode.window.showErrorMessage('Git user name and email are not set. Please configure them.');
            return;
        }
        
        const author = `${authorName} <${authorEmail}>`;
        const filesToAdd = files.map(f => `"${f}"`).join(' ');
        await runCommand(`git add ${filesToAdd}`, cwd);
        
        let commitTime = data.time;
        if (data.randomTime) {
            const h = String(Math.floor(Math.random() * 24)).padStart(2, '0');
            const m = String(Math.floor(Math.random() * 60)).padStart(2, '0');
            const s = String(Math.floor(Math.random() * 60)).padStart(2, '0');
            commitTime = `${h}:${m}:${s}`;
        }
        
        // --- CORRECTED DATE CONSTRUCTION ---
        // Construct the unambiguous YYYY-MM-DD format from the separate inputs.
        const day = String(data.day).padStart(2, '0');
        const month = String(data.month).padStart(2, '0');
        const year = data.year;
        const formattedDate = `${year}-${month}-${day}`;

        const commitDatetime = `${formattedDate} ${commitTime}`;
        const sanitizedMessage = data.message.replace(/"/g, '\\"');
        const commitCommand = `git commit -m "${sanitizedMessage}" --author="${author}"`;
        
        const env = {
            GIT_AUTHOR_DATE: commitDatetime,
            GIT_COMMITTER_DATE: commitDatetime
        };

        await runCommand(commitCommand, cwd, env);
        vscode.window.showInformationMessage(`✅ Successfully committed with backdate: ${commitDatetime}`);
    } catch (error: any) {
        vscode.window.showErrorMessage(`Commit failed: ${error.message}`);
        await runCommand('git reset', cwd);
    }
}

function runCommand(command: string, cwd: string, env: NodeJS.ProcessEnv | undefined = undefined): Promise<string> {
    return new Promise((resolve, reject) => {
        exec(command, { cwd, env: { ...process.env, ...env } }, (error, stdout, stderr) => {
            if (error) {
                reject(new Error(stderr || error.message));
                return;
            }
            resolve(stdout);
        });
    });
}

export function deactivate() {}


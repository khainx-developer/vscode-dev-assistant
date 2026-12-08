import * as vscode from 'vscode';

export interface DevUtilityCommand {
  id: string;
  requiresEditor?: boolean;
  handler: (editor: vscode.TextEditor, context: vscode.ExtensionContext) => void | Promise<void>;
}

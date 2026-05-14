import { Project, SyntaxKind } from 'ts-morph';
import * as path from 'path';
import * as fs from 'fs';

export class CodeEditor {
    static getProject() {
        return new Project({
            skipAddingFilesFromTsConfig: true
        });
    }

    static updateClassMethod(filePath: string, className: string, methodName: string, newMethodText: string): string {
        const fullPath = path.resolve(filePath);
        if (!fs.existsSync(fullPath)) throw new Error(`File not found: ${fullPath}`);

        const project = this.getProject();
        const sourceFile = project.addSourceFileAtPath(fullPath);
        
        const classDecl = sourceFile.getClass(className);
        if (!classDecl) throw new Error(`Class ${className} not found in ${filePath}`);

        const methodDecl = classDecl.getMethod(methodName);
        if (!methodDecl) throw new Error(`Method ${methodName} not found in class ${className}`);

        methodDecl.replaceWithText(newMethodText);
        sourceFile.saveSync();
        return `Successfully updated method ${methodName} in class ${className} (${filePath})`;
    }

    static updateFunction(filePath: string, functionName: string, newFunctionText: string): string {
        const fullPath = path.resolve(filePath);
        if (!fs.existsSync(fullPath)) throw new Error(`File not found: ${fullPath}`);

        const project = this.getProject();
        const sourceFile = project.addSourceFileAtPath(fullPath);
        
        const funcDecl = sourceFile.getFunction(functionName);
        if (!funcDecl) throw new Error(`Function ${functionName} not found in ${filePath}`);

        funcDecl.replaceWithText(newFunctionText);
        sourceFile.saveSync();
        return `Successfully updated function ${functionName} (${filePath})`;
    }
}
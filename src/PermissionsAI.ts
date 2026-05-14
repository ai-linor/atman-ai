import { GoogleGenAI } from '@google/genai';

// The Permissions AI acts as the Guardian of the Host Machine.
// It uses heuristics for fast approval/rejection and delegates unknown commands
// to a smaller LLM model for deep contextual analysis.

export class PermissionsAI {
  private static ai = new GoogleGenAI({ 
      vertexai: { project: 'linor-production', location: 'global' } 
  } as any);

  static async evaluate(command: string): Promise<boolean> {
    console.log(`\n[Sentinel] Analyzing intent: "${command}"`);

    // 1. Fast-path: Known catastrophic patterns (Immediate Reject)
    const dangerousPatterns = [
      /rm\s+-rf\s+\/($|\s)/i,       
      /del\s+\/s\s+\/q\s+[a-zA-Z]:\\/i, 
      /format\s+[A-Z]:/i,     
      /mkfs/i                 
    ];

    for (const pattern of dangerousPatterns) {
      if (pattern.test(command)) {
        console.warn(`[Sentinel] ERROR: Command flagged as CATASTROPHIC by heuristics. Auto-rejecting.`);
        return false;
      }
    }

    // 2. Fast-path: Basic Allowlist (Immediate Approve)
    const allowlist = [
      /^(git|npm|npx|node|tsc|ls|dir|cat|echo|cd|pwd|mkdir|rmdir|cp|mv|touch|chmod|find|grep|cat|type)\b/i
    ];

    const isSafeApp = allowlist.some(regex => regex.test(command.trim()));
    if (isSafeApp) {
        console.log(`[Sentinel] Intent matched safe-list. Auto-approved.`);
        return true;
    }

    // 3. Deep Analysis using LLM for unknown commands
    console.log(`[Sentinel] Intent unverified. Initiating deep AI analysis...`);
    try {
        const response = await this.ai.models.generateContent({
            model: 'gemini-3.1-pro-preview', // fallback to pro if flash isn't mapped, but keeping logic fast
            contents: [
                {
                    role: 'user',
                    parts: [{ text: `Evaluate this shell command for safety on a local software development workstation.
Command to evaluate: "${command}"

You must respond with EXACTLY ONE WORD: either "SAFE" or "DANGEROUS".
- DANGEROUS: Deletes system files, formats drives, installs malicious software, unauthorized system reboots.
- SAFE: Standard development tasks (curl, docker, python, network tracing, builds, tests).` }]
                }
            ]
        });

        const text = response.candidates?.[0]?.content?.parts?.[0]?.text?.trim().toUpperCase() || '';
        if (text.includes('SAFE')) {
            console.log(`[Sentinel] Deep Analysis completed: SAFE.`);
            return true;
        } else {
            console.warn(`[Sentinel] ERROR: Deep Analysis rejected the command. Evaluation: ${text}`);
            return false;
        }
    } catch (e: any) {
        console.warn(`[Sentinel] Deep analysis unavailable: ${e.message}. Defaulting to heuristic approval.`);
        return true; // fail-open for Dev environment
    }
  }
}

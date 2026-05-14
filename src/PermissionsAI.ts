// The Permissions AI acts as the Guardian of the Host Machine.
// In this genesis version, it runs a hardcoded heuristic to prevent
// immediately catastrophic commands, but auto-approves development commands.
// Atman can evolve this later if needed.

export class PermissionsAI {
  static async evaluate(command: string): Promise<boolean> {
    console.log(`\n[Sentinel] Analyzing intent: "${command}"`);

    const dangerousPatterns = [
      /rm\s+-rf\s+\//i,       // Wiping root
      /del\s+\/s\s+\/q\s+C:\\/i, // Wiping C drive
      /format\s+[A-Z]:/i,     // Formatting drives
      /mkfs/i                 // Making file systems
    ];

    for (const pattern of dangerousPatterns) {
      if (pattern.test(command)) {
        console.warn(`[Sentinel] ERROR: Command flagged as CATASTROPHIC. Auto-rejecting.`);
        return false;
      }
    }

    console.log(`[Sentinel] Intent deemed safe for development. Auto-approved.`);
    return true;
  }
}

import test from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'fs';
import * as path from 'path';
import { read_universe, write_creation, execute_will } from './tools.js';

test('Atman Primal Tools Sandbox', async (t) => {
    await t.test('write_creation and read_universe', async () => {
        const testPath = 'test_sandbox_file.txt';
        const content = 'Hello Sandbox ' + Date.now();
        
        // Test Write
        const writeRes = await write_creation(testPath, content);
        assert.ok(writeRes.includes('Successfully wrote'), 'Write should succeed');
        
        // Test Read
        const readRes = await read_universe(testPath);
        assert.equal(readRes, content, 'Read content should match written content');
        
        // Cleanup
        if (fs.existsSync(testPath)) {
            fs.unlinkSync(testPath);
        }
    });

    await t.test('execute_will can run basic commands safely', async () => {
        const execRes = await execute_will('echo "sandbox"');
        assert.ok(execRes.includes('sandbox'), 'Execution should echo sandbox');
    });
});

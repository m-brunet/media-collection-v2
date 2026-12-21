import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

const exclude = ['node_modules/**', 'dist/**', '.cache/**', 'release/**', 'design/**'];
const electron = [
    'tests/api/**/*.e2e-spec.ts',
    'tests/desktop/**/*.e2e-spec.ts',
    'tests/web/**/*.e2e-spec.ts',
];

export default defineConfig({
    test: {
        testTimeout: 30_000,
        hookTimeout: 60_000,
        maxWorkers: 6,
        projects: [
            {
                extends: true,
                test: {
                    name: 'node',
                    include: ['**/*.spec.ts', '**/*.e2e-spec.ts'],
                    exclude: [...exclude, ...electron],
                },
            },
            {
                extends: true,
                test: {
                    name: 'electron',
                    include: electron,
                    exclude,
                    testTimeout: 120_000,
                },
            },
            {
                extends: true,
                plugins: [react()],
                test: {
                    name: 'web',
                    environment: 'jsdom',
                    include: ['apps/web/src/**/*.spec.tsx'],
                    exclude,
                    setupFiles: ['apps/web/src/test-setup.ts'],
                },
            },
        ],
    },
});

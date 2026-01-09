import resolve from '@rollup/plugin-node-resolve';
import typescript from '@rollup/plugin-typescript';
import terser from '@rollup/plugin-terser';

export default [
    // CommonJS (for Node) and ES module (for bundlers) build
    {
        input: 'src/index.ts',
        output: [
            {
                file: 'dist/monitor.cjs.js',
                format: 'cjs',
                sourcemap: true,
                exports: 'named'
            },
            {
                file: 'dist/monitor.esm.js',
                format: 'es',
                sourcemap: true
            }
        ],
        plugins: [
            resolve(),
            typescript({
                tsconfig: './tsconfig.json',
                declaration: true,
                declarationDir: './dist',
                rootDir: './src'
            })
        ]
    },
    // UMD build for browsers
    {
        input: 'src/index.ts',
        output: {
            file: 'dist/monitor.min.js',
            format: 'umd',
            name: 'MonitorCore',
            sourcemap: true,
            exports: 'named'
        },
        plugins: [
            resolve(),
            typescript({
                tsconfig: './tsconfig.json'
            }),
            terser()
        ]
    }
];

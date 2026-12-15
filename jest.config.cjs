/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/__tests__/**/*.test.ts'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1',
  },
  transformIgnorePatterns: ['/node_modules/(?!(@solana|rpc-websockets|uuid)/)'],
  transform: {
    '^.+\\.ts$': [
      'ts-jest',
      {
        tsconfig: {
          esModuleInterop: true,
          strict: true,
          module: 'commonjs',
          moduleResolution: 'node',
          target: 'es2022',
          skipLibCheck: true,
          types: ['jest', 'node'],
        },
      },
    ],
    '^.+\\.js$': ['babel-jest', { configFile: './babel.jest.cjs' }],
  },
}

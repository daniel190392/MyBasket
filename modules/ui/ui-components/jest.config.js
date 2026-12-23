module.exports = {
  // Needed to render components: it mocks the native side of react-native.
  preset: 'react-native',
  moduleNameMapper: { '^prettier$': '<rootDir>/src/testing/prettierStub.js' },
  testMatch: ['**/__tests__/**/*.test.{ts,tsx}'],
  transform: {
    '^.+\\.[jt]sx?$': [
      'babel-jest',
      {
        babelrc: false,
        configFile: false,
        presets: ['module:@react-native/babel-preset'],
      },
    ],
  },
};

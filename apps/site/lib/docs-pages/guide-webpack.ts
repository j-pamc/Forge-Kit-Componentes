import type { DocsPageDef } from '../docs';

export const page: DocsPageDef = {
  slug: 'guide-webpack',
  title: 'Webpack guide',
  intro:
    'How to use ForgeKC with webpack 5: the loaders for the styles and the provider at the root; no ForgeKC-specific rule is needed. The setup below was built with webpack 5.112.2 and React 19 against the local package builds and then opened in a browser to confirm that the button renders without console errors.',
  sections: [
    {
      id: 'what-was-tested',
      title: 'What was tested',
      body: 'Nothing is published to npm yet, so the check linked the built packages into node_modules of a scratch webpack app, built it in production mode and loaded the result in Chromium. The page rendered a Button and the provider set data-mode on <html>, with no console errors. An earlier build of the packages failed on missing file extensions; the package build now writes them, as the next section explains.',
      code: "// src/index.jsx\nimport { createRoot } from 'react-dom/client';\nimport '@forgekc/styles';\nimport { Button, ForgeKCProvider } from '@forgekc/react';\n\ncreateRoot(document.getElementById('root')).render(\n  <ForgeKCProvider>\n    <Button>Save</Button>\n  </ForgeKCProvider>\n);"
    },
    {
      id: 'fully-specified',
      title: 'Strict ESM and file extensions',
      body: "The packages declare type module, and webpack 5 treats that as strict ESM, where every relative import needs a file extension. The compiled files in dist now carry them (export { Button } from './Button.js'), because the package build runs scripts/add-js-extensions.mjs after tsc. An earlier build without extensions stopped webpack with \"The extension in the request is mandatory\". If you use a build that predates the change, add a rule with resolve.fullySpecified set to false for the @forgekc paths. The same extensions let plain Node import the three packages.",
      code: "// only for a build of the packages that predates the extensions\n{\n  test: /\\.m?js$/,\n  include: /@forgekc/,\n  resolve: { fullySpecified: false }\n}"
    },
    {
      id: 'config',
      title: 'A minimal configuration',
      body: 'The check used babel-loader with the automatic JSX runtime for the app code and style-loader with css-loader for the one CSS file that @forgekc/styles resolves to. Set development to false in the React preset when you build in production, otherwise the app imports jsxDEV, which the production runtime does not export. In a real project use mini-css-extract-plugin instead of style-loader if you want a separate CSS file.',
      code: "const path = require('path');\nconst HtmlWebpackPlugin = require('html-webpack-plugin');\n\nmodule.exports = {\n  mode: 'production',\n  entry: './src/index.jsx',\n  output: { path: path.resolve(__dirname, 'dist'), filename: 'main.js', clean: true },\n  resolve: { extensions: ['.jsx', '.js'] },\n  module: {\n    rules: [\n      {\n        test: /\\.jsx?$/,\n        exclude: /node_modules/,\n        use: {\n          loader: 'babel-loader',\n          options: { presets: [['@babel/preset-react', { runtime: 'automatic', development: false }]] }\n        }\n      },\n      { test: /\\.css$/, use: ['style-loader', 'css-loader'] }\n    ]\n  },\n  plugins: [new HtmlWebpackPlugin({ template: './index.html' })]\n};"
    },
    {
      id: 'pitfalls',
      title: 'Pitfalls',
      bullets: [
        'Two copies of React cause an Invalid hook call. Alias react and react-dom to the copy in your project with resolve.alias if your packages are linked.',
        'Import @forgekc/styles once in the entry file, before your own CSS.',
        'style-loader injects the CSS from JavaScript, so there is a short flash of unstyled content; use mini-css-extract-plugin for production.',
        'For the pre-paint theme script, copy the inline script from the Vite guide into your HTML template.'
      ]
    },
    {
      id: 'limits',
      title: 'Limits',
      body: 'The check used a client-only app, the local builds instead of a published package, a production build only (no webpack-dev-server) and Chromium only. Node was checked by importing the three packages directly.'
    }
  ]
};

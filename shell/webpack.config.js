const HtmlWebpackPlugin = require("html-webpack-plugin");
const { ModuleFederationPlugin } = require("webpack").container;
const path = require("path");

module.exports = {
  entry: "./src/index.js",
  mode: "development",
  devServer: {
    port: 3000,
    historyApiFallback: true,
    headers: { "Access-Control-Allow-Origin": "*" },
  },
  output: {
    publicPath: "http://localhost:3000/",
    path: path.resolve(__dirname, "dist"),
  },
  resolve: { extensions: [".js", ".jsx"] },
  module: {
    rules: [
      {
        test: /\.jsx?$/,
        exclude: /node_modules/,
        use: {
          loader: "babel-loader",
          options: {
            presets: [
              "@babel/preset-env",
              // FIX: "React is not defined" at runtime — preset-react
              // defaults to the CLASSIC JSX runtime (compiles JSX to
              // React.createElement, which requires 'React' in scope in
              // every file using JSX). None of this project's .jsx files
              // import React explicitly (only named hooks), which is
              // correct for the AUTOMATIC runtime (React 17+, compiles
              // JSX to calls into react/jsx-runtime instead) but breaks
              // under the classic default. This option switches to it.
              ["@babel/preset-react", { runtime: "automatic" }],
            ],
          },
        },
      },
    ],
  },
  plugins: [
    new ModuleFederationPlugin({
      name: "shell",
      remotes: {
        // Hardcoded for this demo (single-environment sample project).
        // For multi-environment deploys, use the dynamic-remote-loading
        // pattern from the combined-project sample instead — see
        // docs/SHARED_STORE.md for a pointer.
        customer: "customer@http://localhost:3001/remoteEntry.js",
        order: "order@http://localhost:3002/remoteEntry.js",
      },
      // THE key line for the shared-store demo: exposing the store and
      // apolloClient modules means `import { store } from "shell/store"`
      // in a remote resolves to THIS exact module instance, not a
      // separate copy — see shell/src/store/index.js's comment.
      exposes: {
        "./store": "./src/store/index.js",
        "./apolloClient": "./src/apolloClient.js",
      },
      shared: {
        react: { singleton: true, requiredVersion: false },
        "react-dom": { singleton: true, requiredVersion: false },
        "react-redux": { singleton: true, requiredVersion: false },
        "@reduxjs/toolkit": { singleton: true, requiredVersion: false },
        "@apollo/client": { singleton: true, requiredVersion: false },
      },
    }),
    new HtmlWebpackPlugin({
      template: "./public/index.html",
      // See docs/DEPLOYMENT.md — absolute URL from publicPath, injected
      // into index.html via <%= htmlWebpackPlugin.options.CONFIG_JS_URL %>.
      CONFIG_JS_URL: "http://localhost:3000/config.js",
    }),
  ],
};

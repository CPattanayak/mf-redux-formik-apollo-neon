const HtmlWebpackPlugin = require("html-webpack-plugin");
const { ModuleFederationPlugin } = require("webpack").container;
const path = require("path");

module.exports = {
  entry: "./src/index.js",
  mode: "development",
  devServer: {
    port: 3002,
    headers: { "Access-Control-Allow-Origin": "*" },
  },
  output: {
    publicPath: "http://localhost:3002/",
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
      name: "order",
      filename: "remoteEntry.js",
      remotes: {
        shell: "shell@http://localhost:3000/remoteEntry.js",
      },
      exposes: {
        "./OrderSummary": "./src/OrderSummary",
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
      CONFIG_JS_URL: "http://localhost:3002/config.js",
    }),
  ],
};

const HtmlWebpackPlugin = require("html-webpack-plugin");
const { ModuleFederationPlugin } = require("webpack").container;
const path = require("path");

// See shell/webpack.prod.cf.js's comment — same two-pass deploy process.
const CUSTOMER_MF_PUBLIC_URL = "https://customer-mf.pages.dev/";
const SHELL_URL = "https://shell-4kn.pages.dev/remoteEntry.js";

module.exports = {
  entry: "./src/index.js",
  mode: "production",
  output: {
    publicPath: CUSTOMER_MF_PUBLIC_URL,
    path: path.resolve(__dirname, "dist"),
    filename: "[name].[contenthash].js",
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
      name: "customer",
      filename: "remoteEntry.js",
      remotes: {
        shell: `shell@${SHELL_URL}`,
      },
      exposes: {
        "./CustomerForm": "./src/CustomerForm",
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
      CONFIG_JS_URL: `${CUSTOMER_MF_PUBLIC_URL}config.js`,
    }),
  ],
};

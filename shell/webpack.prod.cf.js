const HtmlWebpackPlugin = require("html-webpack-plugin");
const { ModuleFederationPlugin } = require("webpack").container;
const path = require("path");

// FIRST DEPLOY: leave these as placeholders and run
// scripts/deploy-cloudflare.sh once to create the 3 Cloudflare Pages
// projects and get their real *.pages.dev URLs. THEN come back and fill
// in the real values below (for THIS file and the other two apps'
// webpack.prod.cf.js), and redeploy — see docs/DEPLOYMENT.md for the
// full chicken-and-egg explanation of why this is a two-pass process.
const SHELL_PUBLIC_URL = "https://shell-4kn.pages.dev/";
const CUSTOMER_MF_URL = "https://customer-mf.pages.dev/remoteEntry.js";
const ORDER_MF_URL = "https://order-mf.pages.dev/remoteEntry.js";

module.exports = {
  entry: "./src/index.js",
  mode: "production",
  output: {
    publicPath: SHELL_PUBLIC_URL,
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
      name: "shell",
      remotes: {
        customer: `customer@${CUSTOMER_MF_URL}`,
        order: `order@${ORDER_MF_URL}`,
      },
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
      CONFIG_JS_URL: `${SHELL_PUBLIC_URL}config.js`,
    }),
  ],
};

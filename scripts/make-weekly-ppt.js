#!/usr/bin/env node
/**
 * 每周四 七天产出总结 → 直接生成 .pptx（一页一张幻灯片）。
 * 用法：node scripts/make-weekly-ppt.js [周内任意一天 YYYY-MM-DD]
 * 依赖：python-pptx（DSH 运行时自带），通过 python 执行 scripts/make-weekly-ppt.py
 */
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const PY = process.env.PYTHON || "C:/Users/DELL/.dsh/dsh-runtimes/dsh-primary-runtime/dependencies/python/python.exe";

const arg = process.argv[2] || "";
execFileSync(PY, [path.join(ROOT, "scripts", "make-weekly-ppt.py"), ...(arg ? [arg] : [])], {
  stdio: "inherit",
  cwd: ROOT,
  env: { ...process.env, NODE_EXE: process.execPath }, // 把当前 node 路径传给 python 脚本
});

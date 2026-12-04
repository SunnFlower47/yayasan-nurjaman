#!/usr/bin/env node

import { spawn } from "node:child_process";

const STEPS = [
  { name: "check", label: "pnpm check", command: "pnpm check" },
  { name: "e2e", label: "pnpm test:e2e", command: "pnpm test:e2e" },
  { name: "audit", label: "pnpm audit --prod", command: "pnpm audit --prod" },
  { name: "secrets", label: "pnpm secrets:scan", command: "pnpm secrets:scan" },
];

function stripAnsi(text) {
  return text.replace(/\x1b\[[0-9;]*m/g, "");
}

function extractTestCount(stepName, rawOutput) {
  const output = stripAnsi(rawOutput);
  if (stepName === "check") {
    const testsMatch = output.match(/Tests\s+(\d+)\s+passed/i);
    const filesMatch = output.match(/Test Files\s+(\d+)\s+passed/i);
    if (testsMatch) {
      return filesMatch
        ? `${testsMatch[1]} tes (${filesMatch[1]} berkas)`
        : `${testsMatch[1]} tes`;
    }
    return "0 gagal";
  }
  if (stepName === "e2e") {
    const e2eMatch = output.match(/(\d+\s+passed)\s*\(/i);
    const failedMatch = output.match(/(\d+\s+failed)/i);
    if (failedMatch && e2eMatch) return `${e2eMatch[1]}, ${failedMatch[1]}`;
    if (failedMatch) return failedMatch[1];
    return e2eMatch ? `${e2eMatch[1]} E2E` : "-";
  }
  if (stepName === "audit") {
    if (/No known vulnerabilities found/i.test(output)) return "0 kerentanan";
    const vulnMatch = output.match(/(\d+)\s+vulnerabilities/i);
    return vulnMatch ? `${vulnMatch[1]} kerentanan` : "dicek";
  }
  if (stepName === "secrets") {
    const filesMatch = output.match(/(\d+)\s+berkas diperiksa/i);
    return filesMatch ? `${filesMatch[1]} berkas` : "dicek";
  }
  return "-";
}

function runCommand(command) {
  return new Promise((resolve) => {
    const start = Date.now();
    let captured = "";
    const child = spawn(command, {
      shell: true,
      stdio: ["inherit", "pipe", "pipe"],
    });

    child.stdout.on("data", (chunk) => {
      const text = chunk.toString();
      captured += text;
      process.stdout.write(chunk);
    });

    child.stderr.on("data", (chunk) => {
      const text = chunk.toString();
      captured += text;
      process.stderr.write(chunk);
    });

    child.on("close", (code) => {
      const durationSec = ((Date.now() - start) / 1000).toFixed(1);
      resolve({
        exitCode: code ?? 1,
        duration: `${durationSec}s`,
        output: captured,
      });
    });
  });
}

async function main() {
  const results = [];
  let hasFailure = false;

  for (const step of STEPS) {
    console.log(`\n>>> Menjalankan ${step.label}...`);
    const res = await runCommand(step.command);
    const passed = res.exitCode === 0;
    if (!passed) {
      hasFailure = true;
    }
    results.push({
      label: step.label,
      status: passed ? "LULUS" : `GAGAL (${res.exitCode})`,
      count: extractTestCount(step.name, res.output),
      duration: res.duration,
    });
  }

  console.log("\n=== RINGKASAN PNPM GATE ===");
  console.log("| Langkah | Hasil | Jumlah Tes | Durasi |");
  console.log("| :--- | :--- | :--- | ---: |");
  for (const r of results) {
    console.log(`| ${r.label} | ${r.status} | ${r.count} | ${r.duration} |`);
  }

  process.exit(hasFailure ? 1 : 0);
}

main().catch((err) => {
  console.error("Gate error:", err);
  process.exit(1);
});

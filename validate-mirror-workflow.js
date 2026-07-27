const fs = require("fs");
const path = require("path");

const workflow = fs.readFileSync(
  path.join(__dirname, ".github", "workflows", "github-action.yaml"),
  "utf8"
);

function count(needle) {
  return workflow.split(needle).length - 1;
}

function requireInvariant(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

requireInvariant(count("actions/checkout@v7") === 3, "checkout@v7 count drifted");
requireInvariant(count("actions/setup-node@v7") === 1, "setup-node@v7 count drifted");
requireInvariant(count("actions/upload-artifact@v7") === 1, "upload-artifact@v7 count drifted");
requireInvariant(count("actions/download-artifact@v8") === 2, "download-artifact@v8 count drifted");

for (const deprecated of [
  "actions/checkout@v4",
  "actions/setup-node@v4",
  "actions/upload-artifact@v4",
  "actions/download-artifact@v4",
]) {
  requireInvariant(!workflow.includes(deprecated), `deprecated action returned: ${deprecated}`);
}

requireInvariant(
  workflow.includes("image: node:24-alpine"),
  "manifest generation must use the pinned Node 24 container"
);
requireInvariant(
  workflow.includes("verify-mirror-artifact:"),
  "mirror pull requests must verify the artifact roundtrip"
);

const publishJob = workflow.slice(workflow.indexOf("  push-manifest:"));
requireInvariant(
  publishJob.includes("github.repository == 'isbeorn/nina.plugin.manifests'") &&
    publishJob.includes("github.event_name == 'push'"),
  "publication must require an upstream push"
);
requireInvariant(
  !publishJob.includes("github.repository == 'RegulusRemains/nina.plugin.manifests'"),
  "the mirror must never satisfy the publication condition"
);

console.log("Validated Node 24 actions and mirror publication boundary.");

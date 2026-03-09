const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const archiver = require("archiver");

// Build components
console.log("Building components...");
execSync("npm run build:components", { stdio: "inherit" });

// Create archive
console.log("Creating package archive...");
const output = fs.createWriteStream(
  path.join(__dirname, "package-archive.zip")
);
const archive = archiver("zip", { zlib: { level: 9 } });

output.on("close", () => {
  console.log(`Archive created: ${archive.pointer()} total bytes`);
});

archive.on("error", (err) => {
  throw err;
});

archive.pipe(output);

archive.file("index.js", { name: "index.js" });
archive.file("package.json", { name: "package.json" });
archive.file("apple-music-icon.svg", { name: "apple-music-icon.svg" });
archive.directory("components/dist/", "components/dist/");

archive.finalize();

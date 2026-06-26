import { readFileSync, writeFileSync } from "fs";

let src = readFileSync("src/pages/RaceDetail.tsx", "utf-8");
let lines = src.split("\n");

// 1. Remove activeTab state (line 20)
// Find: const [activeTab, setActiveTab] = useState<...>("race");
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes("const [activeTab, setActiveTab] = useState<")) {
    lines.splice(i, 1);
    break;
  }
}

// 2. Remove the SearchableSelect/select tab dropdown
// Find the region with Select component and its onChange
let searchStart = -1, searchEnd = -1;
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('value={activeTab}') && lines[i].includes('onChange')) {
    searchEnd = i;
    // walk backwards to find the opening div or parent
    break;
  }
}

// Actually, let me just find and remove the dropdown select block
// It's between a div that contains searchable-select and the closing of that div
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('SearchableSelect') || (lines[i].includes('value={activeTab}') && lines[i].includes('onChange'))) {
    // Find the start: walk back to find enclosing div or parent
    let start = i;
    while (start > 0 && !lines[start].includes('<div') && !lines[start].includes('{/*')) start--;
    // Find the end: find the matching closing
    let end = i;
    let depth = 0;
    let foundOpen = false;
    while (end < lines.length) {
      if (lines[end].includes('</div>') || lines[end].includes(')}')) depth--;
      if (lines[end].includes('<div') || lines[end].includes('{(')) depth++;
      if (depth <= 0 && foundOpen && end > i) break;
      if (depth > 0) foundOpen = true;
      end++;
    }
    console.log(`Found select at lines ${start}-${end}`);
    lines.splice(start, end - start);
    break;
  }
}

writeFileSync("src/pages/RaceDetail.tsx", lines.join("\n"), "utf-8");
console.log("Done step 1-2");

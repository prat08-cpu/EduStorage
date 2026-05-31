const fs = require('fs');

let content = fs.readFileSync('src/App.jsx', 'utf8');

// For "search", wrap the two cards in a <> ... </>
content = content.replace(
  '{activePage === "search" && (\n              <div className="card" style={{ width: "100%", maxWidth: "800px" }}>',
  '{activePage === "search" && (\n              <>\n              <div className="card" style={{ width: "100%", maxWidth: "800px" }}>'
);

content = content.replace(
  '</div>\n                )}\n              </div>\n            )}\n\n            {activePage === "manage"',
  '</div>\n                )}\n              </div>\n              </>\n            )}\n\n            {activePage === "manage"'
);

// For "manage", wrap the two cards in a <> ... </>
content = content.replace(
  '{activePage === "manage" && (\n              <div className="card" style={{ width: "100%", maxWidth: "800px" }}>',
  '{activePage === "manage" && (\n              <>\n              <div className="card" style={{ width: "100%", maxWidth: "800px" }}>'
);

content = content.replace(
  '</form>\n              </div>\n            )}\n\n            {activePage === "fabric"',
  '</form>\n              </div>\n              </>\n            )}\n\n            {activePage === "fabric"'
);

fs.writeFileSync('src/App.jsx', content);
console.log("Fixed JSX fragments.");

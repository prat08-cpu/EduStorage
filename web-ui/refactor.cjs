const fs = require('fs');

let content = fs.readFileSync('src/App.jsx', 'utf8');

// The goal is to wrap each major section with {activePage === 'something' && ( ... )}
// And simplify the wrapper.

// Find the start of the authenticated area
const authStartIdx = content.indexOf('<>\\n          <div className="grid">');
// Actually, let's just use string replacements.

content = content.replace(
  '<div className="grid">\n            <div className="card">',
  '<div className="page-container" style={{ display: "flex", flexDirection: "column", gap: "2rem", alignItems: "center" }}>\n            {activePage === "issue" && (\n            <div className="card" style={{ width: "100%", maxWidth: "800px" }}>'
);

content = content.replace(
  '</form>\n              </div>\n\n            <div style={{ display: \'flex\', flexDirection: \'column\', gap: \'2.5rem\' }}>\n              <div className="card">\n                <h2>\n                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>\n                  Network Status\n                </h2>',
  '</form>\n              </div>\n            )}\n\n            {activePage === "dashboard" && (\n              <div className="card" style={{ width: "100%", maxWidth: "800px" }}>\n                <h2>\n                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>\n                  Network Status\n                </h2>'
);

content = content.replace(
  '</span>\n                </div>\n              </div>\n\n              <div className="card">\n                <h2>\n                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>\n                  Verify Record\n                </h2>',
  '</span>\n                </div>\n              </div>\n            )}\n\n            {activePage === "verify" && (\n              <div className="card" style={{ width: "100%", maxWidth: "800px" }}>\n                <h2>\n                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>\n                  Verify Record\n                </h2>'
);

content = content.replace(
  '</form>\n              </div>\n            </div>\n          </div>\n\n          <div className="grid">\n            <div style={{ display: \'flex\', flexDirection: \'column\', gap: \'2.5rem\' }}>\n              <div className="card">\n                <h2>\n                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>\n                  Lookup Record\n                </h2>',
  '</form>\n              </div>\n            )}\n\n            {activePage === "search" && (\n              <div className="card" style={{ width: "100%", maxWidth: "800px" }}>\n                <h2>\n                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>\n                  Lookup Record\n                </h2>'
);

content = content.replace(
  '</div>\n                )}\n              </div>\n\n              <div className="card">\n                <h2>\n                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>\n                  Search by Student\n                </h2>',
  '</div>\n                )}\n              </div>\n\n              <div className="card" style={{ width: "100%", maxWidth: "800px", marginTop: "2rem" }}>\n                <h2>\n                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>\n                  Search by Student\n                </h2>'
);

content = content.replace(
  '</div>\n                )}\n              </div>\n            </div>\n\n            <div style={{ display: \'flex\', flexDirection: \'column\', gap: \'2.5rem\' }}>\n              <div className="card">\n                <h2>\n                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>\n                  Revoke Record\n                </h2>',
  '</div>\n                )}\n              </div>\n            )}\n\n            {activePage === "manage" && (\n              <div className="card" style={{ width: "100%", maxWidth: "800px" }}>\n                <h2>\n                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>\n                  Revoke Record\n                </h2>'
);

content = content.replace(
  '</form>\n              </div>\n\n              <div className="card">\n                <h2>\n                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>\n                  Update Grade\n                </h2>',
  '</form>\n              </div>\n\n              <div className="card" style={{ width: "100%", maxWidth: "800px", marginTop: "2rem" }}>\n                <h2>\n                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>\n                  Update Grade\n                </h2>'
);

content = content.replace(
  '</form>\n              </div>\n            </div>\n          </div>\n\n          <div className="card fabric-area">\n            <h2>',
  '</form>\n              </div>\n            )}\n\n            {activePage === "fabric" && (\n            <div className="card fabric-area" style={{ width: "100%", maxWidth: "1000px" }}>\n            <h2>'
);

content = content.replace(
  '</div>\n                </div>\n              </div>\n            </div>\n          </div>\n        </>\n      )}',
  '</div>\n                </div>\n              </div>\n            </div>\n          </div>\n          )}\n        </div>\n      )}'
);

fs.writeFileSync('src/App.jsx', content);
console.log('Done replacing App.jsx');

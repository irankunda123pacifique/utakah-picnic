const fs = require('fs');
let c = fs.readFileSync('C:\\Users\\USER\\Pictures\\utakah\\public\\admin\\app.js', 'utf8');

// Find renderReservations ending and add renderCountdown() call
const idx = c.indexOf("}).join(''); }\n  function renderRecentActivity()");
if (idx !== -1) {
  const before = c.substring(0, idx);
  const after = c.substring(idx + "}).join(''); }\n  function renderRecentActivity()".length);
  c = before + "}).join(''); renderCountdown(); }\n  function renderRecentActivity()" + after;
  fs.writeFileSync('C:\\Users\\USER\\Pictures\\utakah\\public\\admin\\app.js', c);
  console.log('OK - renderCountdown() added');
} else {
  console.log('NOT FOUND');
  const idx2 = c.indexOf('renderRecentActivity()');
  console.log('Context:', JSON.stringify(c.substring(idx2-60, idx2+30)));
}
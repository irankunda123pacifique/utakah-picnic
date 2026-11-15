const fs = require('fs');
let content = fs.readFileSync('C:\\Users\\USER\\Pictures\\utakah\\public\\admin\\app.js', 'utf8');

// Replace the inline countdown text with a data-res-countdown placeholder
const oldPart = "var cd=(['approved','confirmed'].indexOf(r.status)!==-1)?('<div class=\"meta-line\" style=\"color:#1f5a3d\">'+esc(countdownText(r).replace('Time remaining until event: ','\u23f3 '))+'</div>'):'';";
const newPart = "var cd=(['approved','confirmed'].indexOf(r.status)!==-1)?('<div class=\"meta-line\" data-res-countdown=\"'+esc(r._id)+'\" style=\"color:#1f5a3d;min-height:18px\"></div>'):'';";

if (content.indexOf(oldPart) !== -1) {
  content = content.replace(oldPart, newPart);
  console.log('Replaced countdown inline');
} else {
  console.log('oldPart NOT found, trying alternative');
  // Try with different whitespace
  const idx = content.indexOf("countdownText(r).replace");
  if (idx >= 0) {
    console.log('Found at', idx);
    console.log('Context:', JSON.stringify(content.substring(idx-80, idx+180)));
  }
}

// Add renderCountdown() call after the map join in renderReservations
const joinPattern = "}).join(''); }";
const joinIdx = content.indexOf(joinPattern);
if (joinIdx >= 0) {
  // Check this is in renderReservations by looking backwards
  const before = content.substring(Math.max(0, joinIdx-300), joinIdx);
  if (before.includes('renderReservations')) {
    content = content.substring(0, joinIdx) + "}).join(''); renderCountdown(); }" + content.substring(joinIdx + joinPattern.length);
    console.log('Added renderCountdown() call');
  }
}

fs.writeFileSync('C:\\Users\\USER\\Pictures\\utakah\\public\\admin\\app.js', content);
console.log('Done');
// Shared by the scripts that drive the real page. Start the site first (npm start), or set U to another address.
let pw;
try {
  pw = require('playwright');
} catch (e) {
  pw = require(process.env.PLAYWRIGHT || 'playwright');
}
const launch = pw.chromium.launch.bind(pw.chromium);
module.exports = {
  url: process.env.U || 'http://localhost:8080/',
  chromium: { launch: o => launch(process.env.CHROME ? Object.assign({}, o, { executablePath: process.env.CHROME }) : { args: o && o.args }) }
};

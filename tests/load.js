global.window = global; const D = require("path").join(__dirname, "../js/");
["gen","bank","bank-verbal","bank-finance","bank-data","bank-more","more-verbal","more-cases","more-work","hire-bank","make","sheet"].forEach(f => require(D + f + ".js"));

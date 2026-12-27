global.window = global; const D = require("path").join(__dirname, "../js/");
["gen","bank","bank-verbal","bank-finance","bank-data","bank-more","more-verbal","more-cases","more-work","hire-bank","make","sheet","problems","extra","extra-trading","extra-aptitude","extra-finance","extra-business","extra-data","extra-more","extra-puzzles"].forEach(f => require(D + f + ".js"));

/* The online database for live races. Set RACE to null and the app works without them.
   These values are public by design: they only say which Firebase project to talk to (https://firebase.google.com/docs/projects/api-keys).
   firebase/rules.json, pasted into that project's Realtime Database, decides what anyone can read or write. Never put a secret key here. */
window.RACE = window.RACE || {
  apiKey: "AIzaSyDcTyxl9sod9DpglnewJ40QFsp9Zo_-J18",
  authDomain: "daily-test-practice.firebaseapp.com",
  databaseURL: "https://daily-test-practice-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "daily-test-practice",
  appId: "1:283878130993:web:4eda5f480aa5e93d6c5c10"
};

npm install
npm start
goto: http://localhost:3000.

users:	stores accounts
forums:	stores forum categories
posts:	stores messages. Each post references a user and a forum
sessions: stores login token (login saved to localStorage, sent to server with req)

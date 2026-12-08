npm install
npm start
goto: http://localhost:3000.

users:	stores user account information
forums:	stores forum categories, format and forum options.
posts:	stores messages. Each post references a user and a forum.
sessions: stores login token (login saved to local Storage, sent to server with req)

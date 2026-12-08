  ____                                  _
 / ___|__ _ _ __ _ __   ___  _   _ _ __(_)_   _ _ __ ___
| |   / _` | '__| '_ \ / _ \| | | | '__| | | | | '_ ` _ \
| |__| (_| | |  | |_) | (_) | |_| | |  | | |_| | | | | | |
 \____\__,_|_|  | .__/ \___/ \__,_|_|  |_|\__,_|_| |_| |_|
                |_|
		                __
		 __ __ _ _ _   / _|___ _ _ _  _ _ __
		/ _/ _` | '_| |  _/ _ \ '_| || | '  \
		\__\__,_|_|   |_| \___/_|  \_,_|_|_|_|
			      	 by John Miller,
			      	 Evan McKenzie,
				 Alek Rojas

Carpourium Car Forum

This project is a message board	dedicated to everything about cars.
Users can post text responses in various fourms of their choosing.
Admins are capable of deleting entire forums, posts, and other users.
To become and admin one must sign-up while entering a proper ADMIN_CODE
which can be found on line 8 of server.js

1. npm install

2. npm start

The application will run at http://localhost:3000.

Modules:
users:	stores user account information
forums:	stores forum categories, format and forum options.
posts:	stores messages. Each post references a user and a forum.
sessions: stores login token (login saved to local Storage, sent to server with req)

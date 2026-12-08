const express = require('express');
const { MongoClient } = require('mongodb');

const app = express();

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

const path = require('path')
app.use(express.static(__dirname));


app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'login.html'));
});

// Connect to MongoDB
const connectionString = "mongodb://localhost:27017";
const client = new MongoClient(connectionString);

let users;

async function connectDB() {
    await client.connect();

    const database = client.db('userDB');
    users = database.collection('users');

    console.log("Connected to MongoDB");
}

// Register a new user
app.post('/register', async (req, res) => {

    const username = req.body.username;
    const email = req.body.email;
    const password = req.body.password;
    const confirmPassword = req.body.confirmPassword;

    if (password !== confirmPassword) {
    return res.send("Passwords do not match. <a href='/signup.html'>Go back to Sign Up</a>");
}


    if (!username || !email || !password) {
        return res.send("Not all fields are complete. <a href='/signup.html'>Go back to Sign Up</a>");
    }

    const existingUser = await users.findOne({ email: email });

    if (existingUser) {
        return res.send("Email already registered.");
    }

    // Insert new user into MongoDB
    await users.insertOne({
        username: username,
        email: email,
        password: password
    });

    res.send("Account successfully created!");
});


// Login an existing user
app.post('/login', async (req, res) => {

    const email = req.body.email;
    const password = req.body.password;

    // Find user in MongoDB
    const user = await users.findOne({ email: email });

    if (!user) {
        return res.send("User not found.");
    }


    if (user.password !== password) {
        return res.send("Incorrect password.");
    }

    res.send("Login successful! Welcome " + user.username);
});



connectDB().then(() => {

    app.listen(3000, () => {
        console.log("Server running on port 3000");
    });

});


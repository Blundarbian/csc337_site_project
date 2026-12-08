const express = require('express');
const { MongoClient, ObjectId } = require('mongodb');
const crypto = require('crypto');
const path = require('path');

const app = express();
const client = new MongoClient('mongodb://localhost:27017');
const ADMIN_CODE = 'super_dupper';

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(__dirname));

let users;
let forums;
let posts;
let sessions;

function generateSalt() {
    return crypto.randomBytes(16).toString('hex');
}

function hashPassword(password, salt) {
    return new Promise((resolve, reject) => {
        crypto.scrypt(password, salt, 64, (error, hash) => {
            if (error) {
                reject(error);
            } else {
                resolve(hash.toString('hex'));
            }
        });
    });
}

async function verifyPassword(password, salt, passwordHash) {
    const hash = await hashPassword(password, salt);
    return hash === passwordHash;
}

app.use(async (req, res, next) => {
    try {
        const token = req.headers.authorization;

        if (token) {
            const session = await sessions.findOne({
                _id: token,
                expiresAt: { $gt: new Date() }
            });

            if (session) {
                req.userId = session.userId;
            }
        }

        next(); 
    } catch (error) {
        next(error);
    }
});


function loginRequired(req, res, next) {
    if (!req.userId) {
        return res.status(401).json({ error: 'Please log in first.' });
    }
    next();
}

async function adminRequired(req, res, next) {
    if (!req.userId) {
        return res.status(401).json({ error: 'Please log in first.' });
    }

    try {
        const user = await users.findOne({
            _id: new ObjectId(req.userId)
        });

        if (!user || user.role !== 'admin') {
            return res.status(403).json({ error: 'Admins only.' });
        }

        next();
    } catch (error) {
        next(error);
    }
}

app.get(['/', '/index'], (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Create a new account.
app.post('/api/register', async (req, res) => {
    const username = req.body.username;
    const email = req.body.email;
    const password = req.body.password;
    const confirmPassword = req.body.confirmPassword;
    const adminCode = req.body.adminCode;

    if (!username || !email || !password) {
        return res.status(400).json({ error: 'Complete all fields.' });
    }

    if (password !== confirmPassword) {
        return res.status(400).json({ error: 'Passwords do not match.' });
    }

    const existingUser = await users.findOne({ email: email });

    if (existingUser) {
        return res.status(400).json({ error: 'Email already registered.' });
    }

    const role = adminCode === ADMIN_CODE ? 'admin' : 'user';
    const salt = generateSalt();
    const passwordHash = await hashPassword(password, salt);

    const user = {
        username: username,
        email: email,
        passwordHash: passwordHash,
        salt: salt,
        role: role,
        createdAt: new Date()
    };

    const result = await users.insertOne(user);
    const token = crypto.randomBytes(16).toString('hex');

    await sessions.insertOne({
        _id: token,
        userId: result.insertedId.toString(),
        expiresAt: new Date(Date.now()+24*60*60*1000)
	// 24 hr expire
    });

    res.json({
        token: token,
        username: username,
        role: role
    });
});

// Log in an existing user.
app.post('/api/login', async (req, res) => {
    const email = req.body.email;
    const password = req.body.password;

    const user = await users.findOne({ email: email });

    if (!user) {
        return res.status(401).json({ error: 'Email or password is incorrect.' });
    }

    let passwordMatches = false;

    if (user.passwordHash && user.salt) {
        passwordMatches = await verifyPassword(
            password,
            user.salt,
            user.passwordHash
        );
    } else if (user.password === password) {
        const salt = generateSalt();
        const passwordHash = await hashPassword(password, salt);

        await users.updateOne(
            { _id: user._id },
            {
                $set: {
                    passwordHash: passwordHash,
                    salt: salt
                },
                $unset: {
                    password: ''
                }
            }
        );

        passwordMatches = true;
    }

    if (!passwordMatches) {
        return res.status(401).json({ error: 'Email or password is incorrect.' });
    }

    const token = crypto.randomBytes(16).toString('hex');

    await sessions.insertOne({
        _id: token,
        userId: user._id.toString(),
        expiresAt: new Date(Date.now()+24*60*60*1000)
    });

    res.json({
        token: token,
        username: user.username,
        role: user.role || 'user'
    });
});

// Log out and delete the login token.
app.post('/api/logout', async (req, res) => {
    const token = req.headers.authorization;

    if (token) {
        await sessions.deleteOne({ _id: token });
    }

    res.json({ message: 'Logged out.' });
});

// Get the currently logged-in user.
app.get('/api/me', async (req, res) => {
    if (!req.userId) {
        return res.json({ user: null });
    }

    const user = await users.findOne(
        { _id: new ObjectId(req.userId) },
        {
            projection: {
                password: 0,
                passwordHash: 0,
                salt: 0
            }
        }
    );

    res.json({ user: user });
});

// Get all forums.
app.get('/api/forums', async (req, res) => {
    const result = await forums.find().toArray();
    res.json(result);
});

// Create a forum. Admins only.
app.post('/api/forums', adminRequired, async (req, res) => {
    const forum = {
        name: req.body.name,
        description: req.body.description,
        createdBy: new ObjectId(req.userId)
    };

    if (!forum.name || !forum.description) {
        return res.status(400).json({ error: 'Enter a name and description.' });
    }

    await forums.insertOne(forum);
    res.json({ message: 'Forum created.' });
});

// Delete a forum. Admins only.
app.delete('/api/forums/:id', adminRequired, async (req, res) => {
    if (!ObjectId.isValid(req.params.id)) {
        return res.status(400).json({ error: 'Invalid forum ID.' });
    }

    const forumId = new ObjectId(req.params.id);
    const result = await forums.deleteOne({ _id: forumId });

    if (result.deletedCount === 0) {
        return res.status(404).json({ error: 'Forum not found.' });
    }

    await posts.deleteMany({ forum: forumId });

    res.json({ message: 'Forum deleted.' });
});

// Get posts.
app.get('/api/posts', async (req, res) => {
    const result = await posts.find().sort({ createdAt: -1 }).toArray();
    res.json(result);
});

// Delete a post. Admins only.
app.delete('/api/posts/:id', adminRequired, async (req, res) => {
    if (!ObjectId.isValid(req.params.id)) {
        return res.status(400).json({ error: 'Invalid post ID.' });
    }

    const result = await posts.deleteOne({
        _id: new ObjectId(req.params.id)
    });

    if (result.deletedCount === 0) {
        return res.status(404).json({ error: 'Post not found.' });
    }

    res.json({ message: 'Post deleted.' });
});

// Create a post.
app.post('/api/posts', loginRequired, async (req, res) => {
    if (!ObjectId.isValid(req.body.forumId)) {
        return res.status(400).json({ error: 'Invalid forum.' });
    }

    const forum = await forums.findOne({
        _id: new ObjectId(req.body.forumId)
    });

    const user = await users.findOne({
        _id: new ObjectId(req.userId)
    });

    if (!forum || !req.body.title || !req.body.message || !user) {
        return res.status(400).json({ error: 'Complete all post fields.' });
    }

    const post = {
        title: req.body.title,
        message: req.body.message,
        author: user._id,
        authorName: user.username,
        forum: forum._id,
        forumName: forum.name,
        createdAt: new Date()
    };

    await posts.insertOne(post);
    res.json({ message: 'Post created.' });
});

// Connect to MongoDB and start the website.
async function start() {
    await client.connect();

    const database = client.db('carCommunityDB');

    users = database.collection('users');
    forums = database.collection('forums');
    posts = database.collection('posts');
    sessions = database.collection('sessions');

    await sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });

    if (await forums.countDocuments() === 0) {
        await forums.insertMany([
            { name: 'Sports Cars', description: 'Talk about sports cars.' },
            { name: 'Classic Cars', description: 'Talk about classic cars.' },
            { name: 'Car Maintenance', description: 'Ask car repair questions.' },
            { name: 'Electric Cars', description: 'Talk about electric vehicles.' }
        ]);
    }

    app.listen(3000, () => {
        console.log('Server running at http://localhost:3000');
    });
}

start();

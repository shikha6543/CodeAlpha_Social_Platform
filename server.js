const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(express.json());
app.use(cors());

// Connect to MongoDB
mongoose.connect('mongodb://127.0.0.1:27017/minisocial')
    .then(() => console.log('MongoDB Connected Successfully'))
    .catch(err => console.error('MongoDB Connection Error:', err));

// --- DATABASES SCHEMAS ---

// 1. User Schema (Profiles & Followers)
const UserSchema = new mongoose.Schema({
    username: { type: String, unique: true, required: true },
    password: { type: String, required: true },
    bio: { type: String, default: "Full-Stack Dev Exploring Horizons 🚀" },
    followers: [{ type: String }] // Array of usernames who follow this user
});
const User = mongoose.model('User', UserSchema);

// 2. Post Schema (Posts, Likes, Comments)
const PostSchema = new mongoose.Schema({
    username: { type: String, required: true },
    content: { type: String, required: true },
    image: { type: String, default: "" }, // Optional post illustration image
    likes: [{ type: String }], // Array of usernames who liked this post
    comments: [{
        username: { type: String, required: true },
        text: { type: String, required: true },
        createdAt: { type: Date, default: Date.now }
    }],
    createdAt: { type: Date, default: Date.now }
});
const Post = mongoose.model('Post', PostSchema);

// --- API ROUTING ENDPOINTS ---

// Auth System
app.post('/api/auth/register', async (req, res) => {
    try {
        const { username, password } = req.body;
        const newUser = new User({ username, password });
        await newUser.save();
        res.status(201).json({ message: "Account Created!" });
    } catch (err) { res.status(400).json({ error: "Username already exists!" }); }
});

app.post('/api/auth/login', async (req, res) => {
    const { username, password } = req.body;
    const user = await User.findOne({ username, password });
    if (user) { res.json({ username: user.username }); }
    else { res.status(401).json({ error: "Invalid Credentials" }); }
});

// Profile Metadata Fetch
app.get('/api/user/:username', async (req, res) => {
    const user = await User.findOne({ username: req.params.username });
    if (user) {
        res.json({ bio: user.bio, followersCount: user.followers.length, followers: user.followers });
    } else { res.status(404).json({ error: "User not found" }); }
});

// Follow/Unfollow Action Toggle
app.post('/api/user/:target/follow', async (req, res) => {
    const { currentUser } = req.body;
    const targetUser = await User.findOne({ username: req.params.target });
    if (!targetUser) return res.status(404).json({ error: "Target missing" });

    if (targetUser.followers.includes(currentUser)) {
        targetUser.followers = targetUser.followers.filter(u => u !== currentUser);
    } else {
        targetUser.followers.push(currentUser);
    }
    await targetUser.save();
    res.json({ followers: targetUser.followers });
});

// Feed Engine Core
app.get('/api/posts', async (req, res) => {
    const posts = await Post.find().sort({ createdAt: -1 });
    res.json(posts);
});

app.post('/api/posts', async (req, res) => {
    const { username, content, image } = req.body;
    const newPost = new Post({ username, content, image });
    await newPost.save();
    res.status(201).json(newPost);
});

// Like/Unlike Action Toggle
app.post('/api/posts/:id/like', async (req, res) => {
    const { username } = req.body;
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: "Post missing" });

    if (post.likes.includes(username)) {
        post.likes = post.likes.filter(u => u !== username);
    } else {
        post.likes.push(username);
    }
    await post.save();
    res.json(post);
});

// Comment Appending Engine
app.post('/api/posts/:id/comment', async (req, res) => {
    const { username, text } = req.body;
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: "Post missing" });

    post.comments.push({ username, text });
    await post.save();
    res.json(post);
});

// Serve frontend static workspace
app.use(express.static(path.join(__dirname, 'frontend')));

app.listen(8000, () => console.log('Server streaming active on http://127.0.0.1:8000'));
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const router = express.Router();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function createToken(userId) {
    return jwt.sign({ sub: userId }, process.env.JWT_SECRET, { expiresIn: "1d" });
}

function userResponse(user) {
    return {
        id: user._id,
        name: user.name,
        email: user.email
    };
}

router.post("/register", async (req, res) => {
    const body = req.body && typeof req.body === "object" && !Array.isArray(req.body)
        ? req.body
        : {};
    const { name, email, password } = body;

    if (
        typeof name !== "string" ||
        !name.trim() ||
        typeof email !== "string" ||
        !emailPattern.test(email.trim()) ||
        typeof password !== "string" ||
        password.length < 8 ||
        password.length > 72
    ) {
        return res.status(400).json({
            message: "Enter a name, valid email, and password between 8 and 72 characters."
        });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
        return res.status(409).json({ message: "An account with that email already exists." });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    let user;

    try {
        user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            passwordHash
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: "An account with that email already exists." });
        }
        throw error;
    }

    res.status(201).json({
        token: createToken(user._id.toString()),
        user: userResponse(user)
    });
});

router.post("/login", async (req, res) => {
    const body = req.body && typeof req.body === "object" && !Array.isArray(req.body)
        ? req.body
        : {};
    const { email, password } = body;

    if (typeof email !== "string" || typeof password !== "string") {
        return res.status(400).json({ message: "Email and password are required." });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+passwordHash");
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
        return res.status(401).json({ message: "Email or password is incorrect." });
    }

    res.json({
        token: createToken(user._id.toString()),
        user: userResponse(user)
    });
});

module.exports = router;
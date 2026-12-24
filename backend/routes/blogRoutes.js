const express = require("express");
const mongoose = require("mongoose");
const Blog = require("../models/Blog");
const requireAuth = require("../middleware/requireAuth");

const router = express.Router();
const editableFields = ["title", "excerpt", "content", "category", "coverImage", "status"];

function hasValidBlogFields(body, partial) {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return false;
    }

    if (!partial && (typeof body.title !== "string" || !body.title.trim() ||
        typeof body.content !== "string" || !body.content.trim())) {
        return false;
    }

    if (body.title !== undefined && (typeof body.title !== "string" || !body.title.trim())) {
        return false;
    }
    if (body.content !== undefined && (typeof body.content !== "string" || !body.content.trim())) {
        return false;
    }
    if (body.excerpt !== undefined && typeof body.excerpt !== "string") {
        return false;
    }
    if (body.category !== undefined &&
        !["Personal", "Technology", "Creativity", "Lifestyle", "Other"].includes(body.category)) {
        return false;
    }
    if (body.coverImage !== undefined && typeof body.coverImage !== "string") {
        return false;
    }
    if (body.status !== undefined && !["draft", "published"].includes(body.status)) {
        return false;
    }

    return true;
}

function editableBlogFields(body) {
    return Object.fromEntries(
        editableFields
            .filter((field) => body[field] !== undefined)
            .map((field) => [field, body[field]])
    );
}

router.get("/", async (req, res) => {
    const blogs = await Blog.find({ status: "published" })
        .populate("author", "name")
        .sort({ createdAt: -1 })
        .limit(50)
        .lean();

    res.json(blogs);
});

router.get("/mine", requireAuth, async (req, res) => {
    const blogs = await Blog.find({ author: req.userId }).sort({ updatedAt: -1 }).lean();
    res.json(blogs);
});

router.get("/:id", async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: "Invalid blog ID." });
    }

    const blog = await Blog.findOne({ _id: req.params.id, status: "published" })
        .populate("author", "name")
        .lean();
    if (!blog) {
        return res.status(404).json({ message: "Blog not found." });
    }

    res.json(blog);
});

router.post("/", requireAuth, async (req, res) => {
    if (!hasValidBlogFields(req.body, false)) {
        return res.status(400).json({ message: "A title and story are required, with valid post settings." });
    }

    const blog = await Blog.create({
        ...editableBlogFields(req.body),
        author: req.userId
    });
    res.status(201).json(blog);
});

router.patch("/:id", requireAuth, async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: "Invalid blog ID." });
    }
    if (!hasValidBlogFields(req.body, true)) {
        return res.status(400).json({ message: "Invalid blog fields." });
    }

    const blog = await Blog.findOneAndUpdate(
        { _id: req.params.id, author: req.userId },
        { $set: editableBlogFields(req.body) },
        { new: true, runValidators: true }
    );
    if (!blog) {
        return res.status(404).json({ message: "Blog not found." });
    }

    res.json(blog);
});

router.delete("/:id", requireAuth, async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: "Invalid blog ID." });
    }

    const blog = await Blog.findOneAndDelete({ _id: req.params.id, author: req.userId });
    if (!blog) {
        return res.status(404).json({ message: "Blog not found." });
    }

    res.json({ message: "Blog deleted." });
});

module.exports = router;
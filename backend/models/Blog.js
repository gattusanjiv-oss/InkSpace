const mongoose = require("mongoose");

const blogSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100
        },
        excerpt: {
            type: String,
            trim: true,
            maxlength: 180,
            default: ""
        },
        content: {
            type: String,
            required: true,
            trim: true
        },
        category: {
            type: String,
            enum: ["Personal", "Technology", "Creativity", "Lifestyle", "Other"],
            default: "Other"
        },
        coverImage: {
            type: String,
            trim: true,
            default: ""
        },
        status: {
            type: String,
            enum: ["draft", "published"],
            default: "draft"
        },
        author: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        }
    },
    { timestamps: true }
);

blogSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model("Blog", blogSchema);
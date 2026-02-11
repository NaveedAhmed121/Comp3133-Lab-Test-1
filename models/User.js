const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true, trim: true },
    firstname: { type: String, required: true },
    lastname: { type: String, required: true },
    passwordHash: { type: String, required: true }
});

module.exports = mongoose.model("User", userSchema);

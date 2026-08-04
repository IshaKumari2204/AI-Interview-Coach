const mongoose = require("mongoose")

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, "Name is required"]
    },
    email: {
        type: String,
        required: [true, "Email is required"],
        unique: [true, "An account with this email already exists"]
    },
    password: {
        type: String,
        required: [true, "Password is required"]
    }
})

const userModel = mongoose.model("User", userSchema) // User is the name of the collection in the database, and userSchema is the schema that defines the structure of the documents in that collection.

module.exports = userModel
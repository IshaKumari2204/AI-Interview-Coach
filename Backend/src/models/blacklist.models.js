const mongoose = require("mongoose")

const blacklistTokenSchema = new mongoose.Schema({
    token: {
        type: String,
        required: [true, "Token is required"],
        unique: [true, "This token is already blacklisted"]
    }
    
})

const tokenBlacklistModel = mongoose.model("Blacklist", blacklistTokenSchema) // Blacklist is the name of the collection in the database, and blacklistTokenSchema is the schema that defines the structure of the documents in that collection.

module.exports = tokenBlacklistModel
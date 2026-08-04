const mongoose = require("mongoose")

async function connectToDB() {
    const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/proj-genai'
    if (!process.env.MONGO_URI) {
        console.warn('MONGO_URI not set — using local fallback: mongodb://127.0.0.1:27017/proj-genai')
    }
    await mongoose.connect(uri)
    console.log("Connected to database")
}

module.exports = connectToDB
const userModel = require("../models/user.model") // bring in the user model from user.model.js
const jwt = require("jsonwebtoken") // bring in the jsonwebtoken library for creating and verifying JWTs
const bcrypt = require("bcrypt") // bring in the bcrypt library for hashing passwords
const tokenBlacklistModel = require("../models/blacklist.models") // bring in the token blacklist model from blacklist.models.js

async function registerUserController(req, res) {
    const { name, email, password } = req.body // destructuring the request body to get the name, email, and password

    if (!name || !email || !password) {
        return res.status(400).json({ message: "Name, email, and password are required" })
    }
    
    try {
        const hashedPassword = await bcrypt.hash(password, 10) // hash the password before saving it to the database
        const newUser = await userModel.create({ name, email, password: hashedPassword }) // create a new user in the database with the hashed password
        
        const token = jwt.sign({ id: newUser._id }, process.env.JWT_SECRET, { expiresIn: "1h" }) // create a JWT for the new user

        res.cookie("token", token) 

        return res.status(201).json({ message: "User registered successfully", user: { id: newUser._id, name: newUser.name, email: newUser.email }, token }) // send a response with the new user and the JWT
    }
    catch (err) {
        console.log("Error registering user:", err)
        return res.status(500).json({ message: "Internal server error" })
    }
}

async function loginUserController(req, res) {
    const { email, password } = req.body // destructuring the request body to get the email and password

    if (!email || !password) {
        return res.status(400).json({ message: "Email and password are required" })
    }

    try {
        const user = await userModel.findOne({ email }) // find the user in the database by email

        if (!user) {
            return res.status(401).json({ message: "Invalid email or password" })
        }

        const isPasswordValid = await bcrypt.compare(password, user.password) // compare the provided password with the hashed password in the database

        if (!isPasswordValid) {
            return res.status(401).json({ message: "Invalid email or password" })
        }

        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "1h" }) // create a JWT for the logged-in user
        
        res.cookie("token", token) 

        res.status(200).json({ message: "User logged in successfully", user: { id: user._id, name: user.name, email: user.email }, token }) // send a response with the logged-in user and the JWT
    }
    catch (err) {
        console.log("Error logging in user:", err)
        return res.status(500).json({ message: "Internal server error" })
    }
}


async function logoutUserController(req, res) {
    const token = req.cookies.token // get the JWT from the cookies
    if (token) {
       await tokenBlacklistModel.create({ token }) // add the token to the blacklist in the database
    }
    res.clearCookie("token") // clear the JWT cookie
    res.status(200).json({ message: "User logged out successfully" }) // send a response indicating successful logout
}

/**
 * @name getMeController
 * @description Get the current user's information
 * @route GET /api/auth/get-me
 */
async function getMeController(req, res) {
    try {
        const user = await userModel.findById(req.user.id).select("-password") // find the user in the database by ID and exclude the password field
        if (!user) {
            return res.status(404).json({ message: "User not found" })
        }
        res.status(200).json({ user:{
            id: user._id,
            username: user.name,
            email: user.email
        }}) // send a response with the user's information
    }
    catch (err) {
        console.log("Error getting user info:", err)
        return res.status(500).json({ message: "Internal server error" })
    }
}

module.exports = { registerUserController, loginUserController, logoutUserController, getMeController } // export the controller functions for use in other files
